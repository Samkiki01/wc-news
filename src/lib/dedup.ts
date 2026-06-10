/**
 * 🔍 Google SEO 新闻查重引擎
 *
 * 多层去重策略，针对中文新闻内容优化：
 *
 * 第1层: 精确ID匹配 (O(1) hash lookup)
 * 第2层: 规范化标题匹配 (去标点/空格/数字归一化)
 * 第3层: 中文N-gram Jaccard相似度 (bigram + trigram)
 * 第4层: SimHash海明距离 (64位指纹, 大规模快速比对)
 * 第5层: 关键句指纹 (摘要前100字hash)
 * 第6层: 来源去重 (同源同故事的聚合)
 *
 * 决策逻辑:
 *   ≥0.95 相似度 → 确定重复, 丢弃
 *   0.80-0.94  → 高度疑似, 择优保留
 *   0.60-0.79  → 可能重复, 标记低优先级
 *   <0.60      → 唯一内容
 */

import type { NewsItem } from './types';

// ============================================================
// 数据结构
// ============================================================

export interface DupCheckResult {
  isDuplicate: boolean;
  confidence: number;        // 0-1, 重复置信度
  layer: number;             // 在第几层检测到 (1-6)
  matchedWith?: string;      // 匹配到的已存在文章ID
  reason: string;            // 人类可读的原因
  quality: {
    titleLength: number;
    contentLength: number;
    sourceAuthority: number; // 0-1
    publishAge: number;      // 小时
  };
}

export interface CanonicalChoice {
  keep: NewsItem;
  discard: NewsItem[];
  reason: string;
  improvement: string;       // 择优选择改进了什么 (e.g. "更长内容 + 更高权威来源")
}

export interface DedupStats {
  totalChecked: number;
  exactDups: number;         // 第1层
  titleDups: number;          // 第2层
  ngramDups: number;          // 第3层
  simhashDups: number;        // 第4层
  fingerprintDups: number;    // 第5层
  sourceDups: number;         // 第6层
  totalDiscarded: number;
  totalMerged: number;
  lastRun: string;
}

// ============================================================
// 内存索引 (持久化跨请求)
// ============================================================

// 指纹索引 — 所有6层
const idIndex = new Set<string>();
const normalizedTitleIndex = new Map<string, string>();  // normTitle → id
const simhashIndex = new Map<string, string[]>();         // simhash → [id, id, ...]
const fingerprintIndex = new Map<string, string>();       // fp → id
const sourceContentIndex = new Map<string, string[]>();   // sourceName → [id, ...]

// 所有已索引文章的引用 (用于择优比较)
const articleIndex = new Map<string, NewsItem>();

// 统计
const stats: DedupStats = {
  totalChecked: 0,
  exactDups: 0,
  titleDups: 0,
  ngramDups: 0,
  simhashDups: 0,
  fingerprintDups: 0,
  sourceDups: 0,
  totalDiscarded: 0,
  totalMerged: 0,
  lastRun: '',
};

// ============================================================
// 第1层: 精确ID匹配
// ============================================================

function checkExactId(id: string): DupCheckResult | null {
  if (idIndex.has(id)) {
    return {
      isDuplicate: true,
      confidence: 1.0,
      layer: 1,
      matchedWith: id,
      reason: '精确ID匹配 — 完全相同的文章',
      quality: { titleLength: 0, contentLength: 0, sourceAuthority: 0, publishAge: 0 },
    };
  }
  return null;
}

// ============================================================
// 第2层: 规范化标题匹配
// ============================================================

/** 中文标题归一化: 去标点、空格归一、数字替换、繁体转简体占位 */
function normalizeTitle(title: string): string {
  return title
    // 全角→半角标点
    .replace(/[，。！？；：""''《》【】（）\s]+/g, ' ')
    // 半角标点
    .replace(/[,\.!\?;:"'`\[\]\(\)\s]+/g, ' ')
    // 数字归一化 (避免 "3-0" vs "3：0" 差异)
    .replace(/\d+/g, 'N')
    // 英文统一小写
    .toLowerCase()
    // 多余空格
    .replace(/\s+/g, ' ')
    .trim();
}

function checkNormalizedTitle(title: string, currentId: string): DupCheckResult | null {
  const norm = normalizeTitle(title);
  if (norm.length < 8) return null; // 太短的标题跳过

  const existing = normalizedTitleIndex.get(norm);
  if (existing && existing !== currentId) {
    return {
      isDuplicate: true,
      confidence: 0.95,
      layer: 2,
      matchedWith: existing,
      reason: `标题高度相似 — 归一化后匹配: "${norm.slice(0, 60)}"`,
      quality: { titleLength: title.length, contentLength: 0, sourceAuthority: 0, publishAge: 0 },
    };
  }
  return null;
}

// ============================================================
// 第3层: 中文 N-gram Jaccard 相似度
// ============================================================

/** 提取中文 bigram (2-gram) */
function extractBigrams(text: string): Set<string> {
  const cleaned = text.replace(/[^一-鿿]/g, ''); // 只保留中文
  const bigrams = new Set<string>();
  for (let i = 0; i < cleaned.length - 1; i++) {
    bigrams.add(cleaned.slice(i, i + 2));
  }
  return bigrams;
}

/** Jaccard 相似度: |A ∩ B| / |A ∪ B| */
function jaccardSimilarity(a: Set<string>, b: Set<string>): number {
  if (a.size === 0 && b.size === 0) return 0;
  let intersection = 0;
  const smaller = a.size < b.size ? a : b;
  const larger = a.size < b.size ? b : a;
  for (const item of smaller) {
    if (larger.has(item)) intersection++;
  }
  const union = a.size + b.size - intersection;
  return union === 0 ? 0 : intersection / union;
}

function checkNgramSimilarity(
  title: string,
  summary: string,
  currentId: string
): DupCheckResult | null {
  const text = `${title} ${summary.slice(0, 200)}`;
  const currentBigrams = extractBigrams(text);
  if (currentBigrams.size < 5) return null;

  let bestMatch: { id: string; similarity: number } | null = null;

  for (const [existingId, existingItem] of articleIndex) {
    if (existingId === currentId) continue;
    const existingText = `${existingItem.title} ${existingItem.summary.slice(0, 200)}`;
    const existingBigrams = extractBigrams(existingText);
    if (existingBigrams.size < 5) continue;

    const sim = jaccardSimilarity(currentBigrams, existingBigrams);
    if (sim > 0.85 && (!bestMatch || sim > bestMatch.similarity)) {
      bestMatch = { id: existingId, similarity: sim };
    }
  }

  if (bestMatch && bestMatch.similarity >= 0.90) {
    return {
      isDuplicate: true,
      confidence: bestMatch.similarity,
      layer: 3,
      matchedWith: bestMatch.id,
      reason: `中文N-gram高度相似 (${(bestMatch.similarity * 100).toFixed(0)}%) — 疑似同内容不同来源`,
      quality: { titleLength: title.length, contentLength: text.length, sourceAuthority: 0, publishAge: 0 },
    };
  }

  // 中等相似度 — 标记但不丢弃
  if (bestMatch && bestMatch.similarity >= 0.75) {
    return {
      isDuplicate: false, // 不确定，不丢弃
      confidence: bestMatch.similarity,
      layer: 3,
      matchedWith: bestMatch.id,
      reason: `中文N-gram中等相似 (${(bestMatch.similarity * 100).toFixed(0)}%) — 保留但降低优先级`,
      quality: { titleLength: title.length, contentLength: text.length, sourceAuthority: 0, publishAge: 0 },
    };
  }

  return null;
}

// ============================================================
// 第4层: SimHash 64位指纹 + 海明距离
// ============================================================

/** 简化的 SimHash 实现 (针对中文文本) */
function computeSimHash(text: string): string {
  // 提取中文bigram作为特征
  const cleaned = text.replace(/[^一-鿿]/g, '');
  if (cleaned.length < 4) return '0'.repeat(16);

  const weights = new Array(64).fill(0);

  // 以3-gram为特征，字符位置为权重
  for (let i = 0; i < cleaned.length - 2; i++) {
    const trigram = cleaned.slice(i, i + 3);
    const hash = simpleHash64(trigram);
    const weight = 1; // 均匀权重

    for (let j = 0; j < 64; j++) {
      if ((hash >> BigInt(j)) & 1n) {
        weights[j] += weight;
      } else {
        weights[j] -= weight;
      }
    }
  }

  // 生成64位指纹
  let fingerprint = '';
  for (let j = 63; j >= 0; j--) {
    fingerprint += weights[j] >= 0 ? '1' : '0';
  }

  // 压缩为16位hex
  let hex = '';
  for (let i = 0; i < 64; i += 4) {
    const nibble = fingerprint.slice(i, i + 4);
    hex += parseInt(nibble, 2).toString(16);
  }
  return hex;
}

function simpleHash64(str: string): bigint {
  let h = 0n;
  for (let i = 0; i < str.length; i++) {
    h = ((h << 5n) - h) + BigInt(str.charCodeAt(i));
    h = h & 0xFFFFFFFFFFFFFFFFn; // Keep 64 bits
  }
  return h;
}

/** 海明距离: 不同比特位数 */
function hammingDistance(a: string, b: string): number {
  if (a.length !== b.length) return 64;
  let distance = 0;
  for (let i = 0; i < a.length; i++) {
    const diff = parseInt(a[i], 16) ^ parseInt(b[i], 16);
    // 计算4位中有多少位不同
    distance += (diff & 8 ? 1 : 0) + (diff & 4 ? 1 : 0) + (diff & 2 ? 1 : 0) + (diff & 1 ? 1 : 0);
  }
  return distance;
}

function checkSimHash(
  title: string,
  summary: string,
  currentId: string
): DupCheckResult | null {
  const text = `${title} ${summary.slice(0, 300)}`;
  const currentFingerprint = computeSimHash(text);
  if (currentFingerprint === '0'.repeat(16)) return null;

  let bestMatch: { id: string; distance: number } | null = null;

  // 查找桶内的文章 (只比较同一个SimHash桶 = 相同前缀2字符)
  const bucket = currentFingerprint.slice(0, 2);
  const bucketItems = simhashIndex.get(bucket) || [];

  for (const existingId of bucketItems) {
    if (existingId === currentId) continue;
    const existingItem = articleIndex.get(existingId);
    if (!existingItem) continue;

    const existingText = `${existingItem.title} ${existingItem.summary.slice(0, 300)}`;
    const existingFingerprint = computeSimHash(existingText);

    const dist = hammingDistance(currentFingerprint, existingFingerprint);
    if (dist < 8 && (!bestMatch || dist < bestMatch.distance)) {
      bestMatch = { id: existingId, distance: dist };
    }
  }

  if (bestMatch && bestMatch.distance <= 4) {
    return {
      isDuplicate: true,
      confidence: 1 - bestMatch.distance / 64,
      layer: 4,
      matchedWith: bestMatch.id,
      reason: `SimHash海明距离=${bestMatch.distance} — 文本指纹几乎相同`,
      quality: { titleLength: title.length, contentLength: text.length, sourceAuthority: 0, publishAge: 0 },
    };
  }

  if (bestMatch && bestMatch.distance <= 7) {
    return {
      isDuplicate: false, // 边界情况，保留但标记
      confidence: 1 - bestMatch.distance / 64,
      layer: 4,
      matchedWith: bestMatch.id,
      reason: `SimHash海明距离=${bestMatch.distance} — 可能相关但不重复`,
      quality: { titleLength: title.length, contentLength: text.length, sourceAuthority: 0, publishAge: 0 },
    };
  }

  return null;
}

// ============================================================
// 第5层: 关键句指纹 (摘要前100字符)
// ============================================================

function extractKeySentence(text: string): string {
  // 取中文内容的前100个有效字符
  const cleaned = text.replace(/[^一-鿿\d]/g, '');
  return cleaned.slice(0, 100);
}

function checkFingerprint(
  title: string,
  summary: string,
  currentId: string
): DupCheckResult | null {
  const keySentence = extractKeySentence(`${title} ${summary}`);
  if (keySentence.length < 30) return null;

  const existing = fingerprintIndex.get(keySentence);
  if (existing && existing !== currentId) {
    return {
      isDuplicate: true,
      confidence: 0.92,
      layer: 5,
      matchedWith: existing,
      reason: `关键句指纹匹配 — 前100字完全一致`,
      quality: { titleLength: title.length, contentLength: keySentence.length, sourceAuthority: 0, publishAge: 0 },
    };
  }
  return null;
}

// ============================================================
// 第6层: 同源内容聚合
// ============================================================

function checkSourceDuplicate(
  sourceName: string,
  title: string,
  currentId: string
): DupCheckResult | null {
  const existingIds = sourceContentIndex.get(sourceName) || [];

  // 同一个来源，标题高度相似 → 可能是更新的版本
  for (const existingId of existingIds) {
    if (existingId === currentId) continue;
    const existingItem = articleIndex.get(existingId);
    if (!existingItem) continue;

    const existingBigrams = extractBigrams(existingItem.title);
    const currentBigrams = extractBigrams(title);
    const titleSim = jaccardSimilarity(existingBigrams, currentBigrams);

    if (titleSim > 0.80) {
      return {
        isDuplicate: true,
        confidence: 0.88,
        layer: 6,
        matchedWith: existingId,
        reason: `同源内容聚合: "${sourceName}" 发布相似文章 (标题相似度${(titleSim * 100).toFixed(0)}%)`,
        quality: { titleLength: title.length, contentLength: 0, sourceAuthority: getSourceScore(sourceName), publishAge: 0 },
      };
    }
  }

  return null;
}

// ============================================================
// 来源权威度评分
// ============================================================

const HIGH_AUTHORITY = [
  'cctv', 'xinhua', 'people', '新华', '央视', '人民', '中新',
  'espn', 'bbc', 'sky sports', 'goal', 'the athletic',
  'sina', 'sohu', 'netease', 'qq', '腾讯', '新浪', '搜狐', '网易',
  'dongqiudi', 'hupu', '懂球帝', '虎扑',
];

function getSourceScore(source: string): number {
  const lc = source.toLowerCase();
  for (const ha of HIGH_AUTHORITY) {
    if (lc.includes(ha)) return 0.85;
  }
  return 0.5; // 默认中等权威
}

// ============================================================
// 择优选择: 重复时保留哪个
// ============================================================

function scoreArticle(item: NewsItem): number {
  let score = 0;

  // 内容长度 (越长越好, 最高30分)
  const contentLen = item.content.replace(/<[^>]*>/g, '').trim().length;
  score += Math.min(contentLen / 10, 30);

  // 来源权威 (最高25分)
  score += getSourceScore(item.sourceName) * 25;

  // 标题完整性 (最高15分)
  const titleLen = item.title.length;
  if (titleLen >= 20 && titleLen <= 80) score += 15;
  else if (titleLen >= 10) score += 8;

  // 标签丰富度 (最高15分)
  score += Math.min(item.tags.length * 3, 15);

  // 时效性 (最高15分, 越新越高)
  const ageHours = (Date.now() - new Date(item.publishedAt).getTime()) / (1000 * 60 * 60);
  if (ageHours < 1) score += 15;
  else if (ageHours < 6) score += 10;
  else if (ageHours < 24) score += 5;

  return score;
}

export function chooseCanonical(existing: NewsItem, incoming: NewsItem): CanonicalChoice {
  const existingScore = scoreArticle(existing);
  const incomingScore = scoreArticle(incoming);

  const improvements: string[] = [];

  if (incoming.content.replace(/<[^>]*>/g, '').length > existing.content.replace(/<[^>]*>/g, '').length) {
    improvements.push('更长内容');
  }
  if (getSourceScore(incoming.sourceName) > getSourceScore(existing.sourceName)) {
    improvements.push('更高权威来源');
  }
  if (incoming.tags.length > existing.tags.length) {
    improvements.push('更丰富标签');
  }
  if (new Date(incoming.publishedAt) > new Date(existing.publishedAt)) {
    improvements.push('更新发布时间');
  }

  if (incomingScore > existingScore) {
    return {
      keep: incoming,
      discard: [existing],
      reason: `新文章综合评分更高 (${incomingScore.toFixed(0)} vs ${existingScore.toFixed(0)})`,
      improvement: improvements.join(' + ') || '综合质量更优',
    };
  }

  return {
    keep: existing,
    discard: [incoming],
    reason: `保留已有文章 (评分 ${existingScore.toFixed(0)} vs ${incomingScore.toFixed(0)})`,
    improvement: '已有文章质量更优',
  };
}

// ============================================================
// 主编排器: 运行所有6层检查
// ============================================================

export interface DedupDecision {
  result: DupCheckResult;
  canonical?: CanonicalChoice;
  action: 'keep' | 'discard' | 'replace' | 'flag';
}

export function checkDuplicate(item: NewsItem): DedupDecision {
  stats.totalChecked++;

  // 第1层: 精确ID
  const layer1 = checkExactId(item.id);
  if (layer1) {
    stats.exactDups++;
    stats.totalDiscarded++;
    return { result: layer1, action: 'discard' };
  }

  // 第2层: 规范化标题
  const layer2 = checkNormalizedTitle(item.title, item.id);
  if (layer2) {
    stats.titleDups++;
    const existing = articleIndex.get(layer2.matchedWith!);
    if (existing) {
      const canonical = chooseCanonical(existing, item);
      if (canonical.keep.id === item.id) {
        stats.totalMerged++;
        return { result: layer2, canonical, action: 'replace' };
      }
      stats.totalDiscarded++;
      return { result: layer2, canonical, action: 'discard' };
    }
  }

  // 第3层: N-gram Jaccard
  if (articleIndex.size > 0) {
    const layer3 = checkNgramSimilarity(item.title, item.summary, item.id);
    if (layer3?.isDuplicate) {
      stats.ngramDups++;
      stats.totalDiscarded++;
      return { result: layer3, action: 'discard' };
    }
  }

  // 第4层: SimHash
  if (articleIndex.size > 10) {
    const layer4 = checkSimHash(item.title, item.summary, item.id);
    if (layer4?.isDuplicate) {
      stats.simhashDups++;
      const existing = articleIndex.get(layer4.matchedWith!);
      if (existing) {
        const canonical = chooseCanonical(existing, item);
        if (canonical.keep.id === item.id) {
          stats.totalMerged++;
          return { result: layer4, canonical, action: 'replace' };
        }
      }
      stats.totalDiscarded++;
      return { result: layer4, canonical: undefined, action: 'discard' };
    }
  }

  // 第5层: 关键句指纹
  const layer5 = checkFingerprint(item.title, item.summary, item.id);
  if (layer5) {
    stats.fingerprintDups++;
    stats.totalDiscarded++;
    return { result: layer5, action: 'discard' };
  }

  // 第6层: 来源聚合
  const layer6 = checkSourceDuplicate(item.sourceName, item.title, item.id);
  if (layer6) {
    stats.sourceDups++;
    const existing = articleIndex.get(layer6.matchedWith!);
    if (existing) {
      const canonical = chooseCanonical(existing, item);
      if (canonical.keep.id === item.id) {
        stats.totalMerged++;
        return { result: layer6, canonical, action: 'replace' };
      }
    }
    stats.totalDiscarded++;
    return { result: layer6, canonical: undefined, action: 'discard' };
  }

  // 通过所有检查 → 索引并保留
  indexArticle(item);
  return {
    result: { isDuplicate: false, confidence: 0, layer: 0, reason: '唯一内容', quality: { titleLength: item.title.length, contentLength: item.content.length, sourceAuthority: getSourceScore(item.sourceName), publishAge: 0 } },
    action: 'keep',
  };
}

// ============================================================
// 索引管理
// ============================================================

function indexArticle(item: NewsItem): void {
  // 第1层索引
  idIndex.add(item.id);

  // 第2层索引
  const norm = normalizeTitle(item.title);
  if (norm.length >= 8) {
    normalizedTitleIndex.set(norm, item.id);
  }

  // 第4层索引 (SimHash 桶)
  const text = `${item.title} ${item.summary.slice(0, 300)}`;
  const fingerprint = computeSimHash(text);
  const bucket = fingerprint.slice(0, 2);
  const bucketItems = simhashIndex.get(bucket) || [];
  bucketItems.push(item.id);
  simhashIndex.set(bucket, bucketItems.slice(-50)); // 限制桶大小

  // 第5层索引
  const keySentence = extractKeySentence(`${item.title} ${item.summary}`);
  if (keySentence.length >= 30) {
    fingerprintIndex.set(keySentence, item.id);
  }

  // 第6层索引
  const sourceItems = sourceContentIndex.get(item.sourceName) || [];
  sourceItems.push(item.id);
  sourceContentIndex.set(item.sourceName, sourceItems.slice(-30));

  // 全量索引
  articleIndex.set(item.id, item);

  // 定期清理 (保持 < 5000 条索引)
  if (articleIndex.size > 5000) {
    pruneIndex();
  }
}

function pruneIndex(): void {
  const entries = [...articleIndex.entries()]
    .sort(([, a], [, b]) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime());

  // 保留最新的3000条
  const toKeep = entries.slice(0, 3000);
  const keepIds = new Set(toKeep.map(([id]) => id));

  // 清理所有索引
  for (const id of idIndex) {
    if (!keepIds.has(id)) idIndex.delete(id);
  }
  for (const [title, id] of normalizedTitleIndex) {
    if (!keepIds.has(id)) normalizedTitleIndex.delete(title);
  }
  for (const [bucket, ids] of simhashIndex) {
    simhashIndex.set(bucket, ids.filter(id => keepIds.has(id)));
  }
  for (const [fp, id] of fingerprintIndex) {
    if (!keepIds.has(id)) fingerprintIndex.delete(fp);
  }
  for (const [source, ids] of sourceContentIndex) {
    sourceContentIndex.set(source, ids.filter(id => keepIds.has(id)));
  }
  for (const [id] of articleIndex) {
    if (!keepIds.has(id)) articleIndex.delete(id);
  }
}

// ============================================================
// 批量查重 (用于RSS抓取流程)
// ============================================================

export interface BatchDedupResult {
  unique: NewsItem[];
  duplicates: { item: NewsItem; reason: string; confidence: number }[];
  replaced: { oldId: string; newItem: NewsItem; reason: string }[];
  stats: DedupStats;
}

export function dedupBatch(items: NewsItem[]): BatchDedupResult {
  const unique: NewsItem[] = [];
  const duplicates: { item: NewsItem; reason: string; confidence: number }[] = [];
  const replaced: { oldId: string; newItem: NewsItem; reason: string }[] = [];

  for (const item of items) {
    const decision = checkDuplicate(item);

    switch (decision.action) {
      case 'keep':
        unique.push(item);
        break;
      case 'discard':
        duplicates.push({
          item,
          reason: decision.result.reason,
          confidence: decision.result.confidence,
        });
        break;
      case 'replace':
        if (decision.canonical) {
          // 移除旧文章索引，添加新文章
          idIndex.delete(decision.canonical.discard[0].id);
          articleIndex.delete(decision.canonical.discard[0].id);
          unique.push(decision.canonical.keep);
          replaced.push({
            oldId: decision.canonical.discard[0].id,
            newItem: decision.canonical.keep,
            reason: decision.canonical.reason,
          });
        } else {
          unique.push(item);
        }
        break;
      case 'flag':
        // 标记为低优先级但仍保留
        unique.push(item);
        break;
    }
  }

  stats.lastRun = new Date().toISOString();

  return { unique, duplicates, replaced, stats: getDedupStats() };
}

// ============================================================
// 统计和监控
// ============================================================

export function getDedupStats(): DedupStats {
  return {
    ...stats,
    lastRun: stats.lastRun || new Date().toISOString(),
  };
}

export function getDedupHealthReport(): {
  score: number;
  status: 'good' | 'warning' | 'bad';
  dedupRate: string;
  indexSize: number;
  layersActive: { layer: number; name: string; hits: number; active: boolean }[];
} {
  const total = stats.totalChecked || 1;
  const dupRate = (stats.totalDiscarded / total) * 100;

  return {
    score: Math.max(0, 100 - dupRate * 2), // 重复率越低越好
    status: dupRate < 10 ? 'good' : dupRate < 25 ? 'warning' : 'bad',
    dedupRate: `${dupRate.toFixed(1)}%`,
    indexSize: articleIndex.size,
    layersActive: [
      { layer: 1, name: '精确ID', hits: stats.exactDups, active: true },
      { layer: 2, name: '标题归一化', hits: stats.titleDups, active: true },
      { layer: 3, name: 'N-gram Jaccard', hits: stats.ngramDups, active: true },
      { layer: 4, name: 'SimHash 64位', hits: stats.simhashDups, active: true },
      { layer: 5, name: '关键句指纹', hits: stats.fingerprintDups, active: true },
      { layer: 6, name: '同源聚合', hits: stats.sourceDups, active: true },
    ],
  };
}

/** 重置索引 (开发/调试用) */
export function resetDedupIndex(): void {
  idIndex.clear();
  normalizedTitleIndex.clear();
  simhashIndex.clear();
  fingerprintIndex.clear();
  sourceContentIndex.clear();
  articleIndex.clear();
  Object.assign(stats, {
    totalChecked: 0, exactDups: 0, titleDups: 0, ngramDups: 0,
    simhashDups: 0, fingerprintDups: 0, sourceDups: 0,
    totalDiscarded: 0, totalMerged: 0, lastRun: '',
  });
}

/** 预装已有文章到索引 (启动时/刷新后调用) */
export function reindexAll(items: NewsItem[]): void {
  resetDedupIndex();
  // 按时间排序，旧文章先入索引
  const sorted = [...items].sort(
    (a, b) => new Date(a.publishedAt).getTime() - new Date(b.publishedAt).getTime()
  );
  for (const item of sorted) {
    indexArticle(item);
    stats.totalChecked++;
  }
}
