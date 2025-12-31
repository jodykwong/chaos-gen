/**
 * Subscribe Command - Story 6.4 Implementation
 * Handles `chaos-gen subscribe` command
 */

import chalk from 'chalk';
import { SubscriptionManager } from '../../services/subscription-manager/subscription-manager.js';
import { ErrorFormatter } from '../utils/error-formatter.js';

/**
 * Subscribe command handler
 * Initiates Pro subscription checkout
 */
export async function subscribeCommand(): Promise<void> {
  try {
    console.error(chalk.cyan('🔔 Starting Pro subscription checkout...'));
    console.error('');

    // Check if user already has an active subscription
    console.error(chalk.gray('  检查现有订阅...'));
    const hasActiveResult = await SubscriptionManager.hasActiveSubscription();

    if (hasActiveResult) {
      console.error(chalk.yellow('⚠️  您已有激活的 Pro 订阅'));
      console.error('');
      console.error('要查看订阅状态，请运行:');
      console.error(chalk.blue('  chaos-gen quota --verbose'));
      console.error('');
      process.exit(0);
    }

    // Check for pending checkout session
    console.error(chalk.gray('  检查待支付结账...'));
    const pendingSessionResult = await SubscriptionManager.getPendingCheckoutSession();

    if (pendingSessionResult.ok && pendingSessionResult.value) {
      const session = pendingSessionResult.value;
      displayPendingCheckoutMessage(session.url, session.expiresAt);
      process.exit(0);
    }

    // Create new checkout session
    console.error(chalk.gray('  创建 Stripe 结账会话...'));

    const checkoutResult = await SubscriptionManager.createCheckoutSession(
      'https://chaos-gen.dev'
    );

    if (!checkoutResult.ok) {
      console.error(chalk.red('✗ 创建结账会话失败'));
      console.error('');
      console.error(ErrorFormatter.format(checkoutResult.error as unknown as Error));
      process.exit(1);
    }

    const session = checkoutResult.value;

    // Display checkout information
    console.error(chalk.green('✓ 结账会话已创建'));
    console.error('');
    displayCheckoutSession(session.url, session.sessionId, session.expiresAt);

    process.exit(0);
  } catch (error) {
    console.error(chalk.red('✗ 订阅命令失败'));
    console.error('');
    console.error(ErrorFormatter.format(error as Error));
    process.exit(1);
  }
}

/**
 * Confirm subscription payment
 * Called after successful Stripe payment
 */
export async function confirmSubscriptionPayment(sessionId: string): Promise<void> {
  try {
    console.error(chalk.cyan('🔔 确认订阅支付...'));
    console.error('');

    const confirmResult = await SubscriptionManager.confirmPaymentAndActivate(sessionId);

    if (!confirmResult.ok) {
      console.error(chalk.red('✗ 订阅激活失败'));
      console.error('');
      console.error(ErrorFormatter.format(confirmResult.error as unknown as Error));
      process.exit(1);
    }

    const subscription = confirmResult.value;

    console.error(chalk.green('✓ Pro 订阅已激活！'));
    console.error('');
    displaySubscriptionSuccess(subscription);

    process.exit(0);
  } catch (error) {
    console.error(chalk.red('✗ 确认支付失败'));
    console.error('');
    console.error(ErrorFormatter.format(error as Error));
    process.exit(1);
  }
}

/**
 * Display pending checkout message
 */
function displayPendingCheckoutMessage(checkoutUrl: string, expiresAt: string): void {
  const expiresDate = new Date(expiresAt);
  const now = new Date();
  const hoursRemaining = Math.ceil((expiresDate.getTime() - now.getTime()) / (60 * 60 * 1000));

  console.log('');
  console.log(chalk.yellow('⏳ 待支付的结账会话'));
  console.log('');
  console.log('您有一个待支付的 Stripe 结账会话。');
  console.log(`会话将在 ${hoursRemaining} 小时后过期。`);
  console.log('');
  console.log('请访问以下链接完成支付:');
  console.log(chalk.blue.underline(checkoutUrl));
  console.log('');
  console.log('或运行此命令重新开始新的结账:');
  console.log(chalk.gray('  chaos-gen subscribe --new'));
}

/**
 * Display checkout session information
 */
function displayCheckoutSession(
  checkoutUrl: string,
  sessionId: string,
  expiresAt: string
): void {
  const expiresDate = new Date(expiresAt);
  const now = new Date();
  const hoursRemaining = Math.ceil((expiresDate.getTime() - now.getTime()) / (60 * 60 * 1000));

  console.log(chalk.cyan('💳 Pro 订阅 - $29/月'));
  console.log('');
  console.log('功能:');
  console.log('  • 每月 500 次生成');
  console.log('  • 优先支持');
  console.log('  • 自动续费');
  console.log('');
  console.log('请访问以下链接完成支付:');
  console.log(chalk.blue.underline(checkoutUrl));
  console.log('');
  console.log(chalk.gray(`会话 ID: ${sessionId}`));
  console.log(chalk.gray(`会话将在 ${hoursRemaining} 小时后过期`));
  console.log('');
  console.log('支付完成后，您的 Pro 配额将立即激活。');
}

/**
 * Display subscription success message
 */
function displaySubscriptionSuccess(subscription: {
  status: string;
  expiresAt: string;
  stripeCustomerId?: string;
}): void {
  const expiresDate = new Date(subscription.expiresAt);
  const daysRemaining = Math.ceil(
    (expiresDate.getTime() - Date.now()) / (24 * 60 * 60 * 1000)
  );

  console.log(chalk.green('🎉 恭喜！Pro 订阅已激活'));
  console.log('');
  console.log('订阅信息:');
  console.log(`  状态: ${subscription.status}`);
  console.log(`  客户 ID: ${subscription.stripeCustomerId}`);
  console.log(`  过期时间: ${daysRemaining} 天后 (${expiresDate.toLocaleDateString()})`);
  console.log('');
  console.log('您现在可以使用以下功能:');
  console.log('  • 每月 500 次生成');
  console.log('  • 无需等待即可开始生成');
  console.log('');
  console.log('要查看您的配额状态，请运行:');
  console.log(chalk.blue('  chaos-gen quota'));
}
