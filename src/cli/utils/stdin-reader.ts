import { stdin } from 'process';

/**
 * 从 stdin 读取内容，带超时处理
 * @param timeoutMs - 读取超时时间（毫秒），默认 5000ms
 * @returns 读取的内容
 * @throws 如果超时或发生错误
 */
export async function readStdinWithTimeout(timeoutMs: number = 5000): Promise<string> {
  return Promise.race([
    readStdinContent(),
    createTimeout(timeoutMs)
  ]);
}

/**
 * 实际读取 stdin 内容
 */
async function readStdinContent(): Promise<string> {
  const chunks: Buffer[] = [];

  for await (const chunk of stdin) {
    chunks.push(Buffer.from(chunk));
  }

  const content = Buffer.concat(chunks).toString('utf-8');

  // 检查是否有实际内容
  if (!content || content.trim() === '') {
    throw new Error('未检测到 stdin 输入');
  }

  return content;
}

/**
 * 创建一个超时 Promise
 */
function createTimeout(ms: number): Promise<never> {
  return new Promise((_, reject) => {
    setTimeout(() => {
      reject(new Error(`stdin 读取超时（${ms}ms）`));
    }, ms);
  });
}
