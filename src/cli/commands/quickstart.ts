import { writeFile } from 'fs/promises';
import { select, input, confirm } from '@inquirer/prompts';
import chalk from 'chalk';
import ora from 'ora';
import { SCHEMA_TEMPLATES, getTemplateByName } from '../utils/schema-templates.js';
import { validateSchema } from '../../core/schema/validator.js';
import { ChaosDataGenerator } from '../../services/chaos-engine/index.js';
import { OutputFormatter } from '../../services/chaos-engine/output-formatter.js';
import type { FormatterOutputOptions } from '../../services/chaos-engine/output-formatter.js';

/**
 * quickstart 命令处理函数
 * 交互式引导用户快速生成第一个测试数据集
 */
export async function quickstartCommand(): Promise<void> {
  try {
    // 显示欢迎信息
    console.log(chalk.cyan('╔══════════════════════════════════════════════════════════════╗'));
    console.log(chalk.cyan('║') + chalk.bold('          👋 欢迎使用 Chaos Generator!                    ') + chalk.cyan('║'));
    console.log(chalk.cyan('╚══════════════════════════════════════════════════════════════╝'));
    console.log('');
    console.log(chalk.gray('   我将帮助您快速生成第一个混沌测试数据集。'));
    console.log('');

    // 步骤 1: 选择数据类型
    const templateChoices = SCHEMA_TEMPLATES.map(t => ({
      name: `${t.name} - ${chalk.gray(t.description)}`,
      value: t.name
    }));

    templateChoices.push({
      name: chalk.yellow('自定义 Schema (高级)'),
      value: 'custom'
    });

    const templateName = await select({
      message: '您想测试什么类型的数据?',
      choices: templateChoices
    });

    // 处理自定义 Schema
    if (templateName === 'custom') {
      console.log('');
      console.log(chalk.yellow('💡 提示: 自定义 Schema 需要您提供 JSON Schema 文件'));
      console.log(chalk.gray('   请使用: chaos-gen generate <your-schema.json>'));
      console.log(chalk.gray('   或查看示例: chaos-gen examples'));
      console.log('');
      process.exit(0);
    }

    const template = getTemplateByName(templateName);
    if (!template) {
      console.error(chalk.red('✗ 模板未找到'));
      process.exit(1);
    }

    // 步骤 2: 询问数据条数
    const countStr = await input({
      message: '生成多少条数据?',
      default: '10',
      validate: (value) => {
        const num = parseInt(value, 10);
        if (isNaN(num) || num < 1 || num > 100) {
          return '请输入 1-100 之间的整数';
        }
        return true;
      }
    });
    const count = parseInt(countStr, 10);

    // 步骤 3: 选择输出格式
    const format = await select({
      message: '输出格式?',
      choices: [
        { name: 'JSON (推荐)', value: 'json' },
        { name: 'CSV', value: 'csv' },
        { name: 'SQL', value: 'sql' }
      ],
      default: 'json'
    });

    // 步骤 4: 询问是否保存 Schema
    const saveSchema = await confirm({
      message: '是否保存 Schema 文件以便后续使用?',
      default: true
    });

    let schemaPath: string | undefined;
    if (saveSchema) {
      const defaultSchemaName = `${templateName.toLowerCase().replace(/\s+/g, '-')}-schema.json`;
      schemaPath = await input({
        message: 'Schema 文件名:',
        default: defaultSchemaName
      });
    }

    console.log('');

    // 执行生成
    const spinner = ora('正在生成测试数据...').start();

    try {
      // 1. 验证 Schema
      const validateResult = validateSchema(template.schema);
      if (!validateResult.ok) {
        spinner.fail('Schema 验证失败');
        console.error(chalk.red(validateResult.error.message));
        process.exit(1);
      }

      // 2. 生成数据
      const generateResult = ChaosDataGenerator.generateChaosData(
        template.schema,
        { limit: count }
      );

      if (!generateResult.ok) {
        spinner.fail('数据生成失败');
        console.error(chalk.red(generateResult.error.message));
        process.exit(1);
      }

      const { data, summary } = generateResult.value;

      // 3. 保存 Schema (如果需要)
      if (schemaPath) {
        await writeFile(
          schemaPath,
          JSON.stringify(template.schema, null, 2),
          'utf-8'
        );
        spinner.text = `Schema 已保存: ${schemaPath}`;
      }

      // 4. 格式化并保存输出
      const outputPath = `chaos-test-data.${format}`;
      const formatterOptions: FormatterOutputOptions = {
        format: format as 'json' | 'csv' | 'sql',
        tableName: 'chaos_test_data',
        quiet: false
      };

      const output = OutputFormatter.format(data, formatterOptions, { summary });
      await writeFile(outputPath, output, 'utf-8');

      spinner.succeed(chalk.green('成功生成测试数据!'));

      // 显示结果摘要
      console.log('');
      console.log(chalk.bold('📊 生成摘要:'));
      console.log(chalk.gray(`   数据条数: ${data.length}`));
      console.log(chalk.gray(`   边界值:   ${summary.categories.boundary} 条`));
      console.log(chalk.gray(`   注入数据: ${summary.categories.injection} 条`));
      console.log(chalk.gray(`   格式异常: ${summary.categories.format} 条`));
      console.log('');
      console.log(chalk.green(`✓ 数据已保存: ${outputPath}`));
      if (schemaPath) {
        console.log(chalk.green(`✓ Schema已保存: ${schemaPath}`));
      }

      // 显示下一步建议
      console.log('');
      console.log(chalk.bold('📖 下一步:'));
      console.log(chalk.gray(`   1. 查看生成的数据:`));
      console.log(chalk.cyan(`      cat ${outputPath}`));
      if (schemaPath) {
        console.log(chalk.gray(`   2. 使用您的 Schema 再次生成:`));
        console.log(chalk.cyan(`      chaos-gen generate ${schemaPath} -c ${count}`));
      }
      console.log(chalk.gray(`   3. 了解更多选项:`));
      console.log(chalk.cyan(`      chaos-gen generate --help`));
      console.log(chalk.gray(`   4. 查看更多 Schema 示例:`));
      console.log(chalk.cyan(`      chaos-gen examples`));
      console.log('');

    } catch (error) {
      spinner.fail('生成过程出错');
      console.error(chalk.red((error as Error).message));
      process.exit(1);
    }

  } catch (error) {
    // 处理用户取消或其他错误
    if ((error as any).name === 'ExitPromptError') {
      console.log('');
      console.log(chalk.yellow('已取消'));
      process.exit(0);
    }

    console.error(chalk.red('✗ 发生错误:'), (error as Error).message);
    process.exit(1);
  }
}
