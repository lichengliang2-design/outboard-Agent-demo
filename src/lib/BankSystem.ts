import { GoogleGenAI } from "@google/genai";

export class BankProduct {
  name: string;
  productType: string;
  advantages: string[];

  constructor(name: string, productType: string) {
    this.name = name;
    this.productType = productType;
    this.advantages = [];
  }

  getAdvantages(): string {
    return this.advantages.map(adv => `- ${adv}`).join("\n");
  }
}

export class TianTianYing extends BankProduct {
  constructor() {
    super("周周盈", "投资型");
    this.advantages = [
      "起投金额低，100元即可参与",
      "年化收益4.2%-5.5%，远高于活期存款",
      "灵活申赎，T+1到账，流动性强",
      "银行保本，风险等级R1（极低风险）"
    ];
  }
}

export class RongEJie extends BankProduct {
  constructor() {
    super("容易借", "借款型");
    this.advantages = [
      "年化利率低至3.85%，无手续费",
      "最高可借30万元，额度循环使用",
      "审批快，最快1分钟到账",
      "还款灵活，支持分期/随借随还"
    ];
  }
}

export class ShengJinYouLi extends BankProduct {
  constructor() {
    super("巨好存", "存款型");
    this.advantages = [
      "5年期年利率3.15%，比普通定存高0.5个百分点",
      "存款保险覆盖，本金100%保障",
      "可叠加积分，积分兑换话费/礼品",
      "支持部分提前支取，剩余金额仍按原利率计息"
    ];
  }
}

export class ScriptLibrary {
  scriptDict: Record<string, string>;
  advantageShort: Record<string, string>;

  constructor() {
    this.scriptDict = {
      welcome: "您好，我是XX银行的智能外呼专员，请问您是{name}先生/女士吗？",
      identity_verify_prompt: "为了保障您的信息安全，请提供您的身份证后4位和手机号后4位，谢谢配合！",
      identity_verify_success: "身份核验通过，感谢您的配合！",
      identity_verify_fail: "身份核验失败，请核对信息后重新提供（您还有{remaining_attempts}次机会）。",
      identity_verify_max_fail: "您多次输入错误，为保障账户安全，本次通话将结束，请稍后联系人工客服。祝您生活愉快！",
      product_recommend_init: "今天致电是想向您推荐我行的{product_name}（{product_type}），这款产品是我行的明星产品哦！",
      product_advantage: "您问的{product_name}优势非常突出：\n{advantages}",
      switch_product: "好的，那我为您介绍我行的{product_name}（{product_type}），这款产品的核心特点是：{advantages_short}",
      apply_product: "好的，我已经将{product_name}的办理链接发送到您的手机短信中，请注意查收。您也可以直接在手机银行APP中进行办理。感谢您的支持，祝您生活愉快！",
      transfer_human: "好的，我帮您转接人工客服进行详细解答和办理，请稍候...",
      reject: "非常抱歉打扰到您，如果后续有金融产品需求，欢迎随时致电我行客服热线95XXX，祝您生活愉快！",
      other: "非常抱歉，我暂时没理解您的问题，您可以询问{product_list}的相关优势，或告诉我想了解哪类产品，我会详细解答。"
    };
    this.advantageShort = {
      "周周盈": "低门槛、高收益、灵活申赎",
      "容易借": "低利率、高额度、审批快",
      "巨好存": "高利率、保本、积分福利"
    };
  }

  getScript(intent: string, product?: BankProduct, userInfo?: any, extraParams?: any): string {
    let script = this.scriptDict[intent] || this.scriptDict["other"];
    if (script.includes("{name}") && userInfo) {
      script = script.replace("{name}", userInfo.name || "客户");
    }
    if (script.includes("{remaining_attempts}") && extraParams?.remaining_attempts !== undefined) {
      script = script.replace("{remaining_attempts}", extraParams.remaining_attempts.toString());
    }
    if (script.includes("{product_name}") && product) {
      script = script.replace(/{product_name}/g, product.name);
    }
    if (script.includes("{product_type}") && product) {
      script = script.replace(/{product_type}/g, product.productType);
    }
    if (script.includes("{advantages}") && product) {
      script = script.replace("{advantages}", product.getAdvantages());
    }
    if (script.includes("{advantages_short}") && product) {
      script = script.replace("{advantages_short}", this.advantageShort[product.name]);
    }
    if (script.includes("{product_list}")) {
      script = script.replace("{product_list}", "周周盈、容易借、巨好存");
    }
    return script;
  }
}

export class IdentityVerifier {
  userRealInfo: any;
  verified: boolean;

  constructor(userRealInfo: any) {
    this.userRealInfo = userRealInfo;
    this.verified = false;
  }

  verify(idLast4: string, phoneLast4: string): boolean {
    if (idLast4 === this.userRealInfo.id_last4 && phoneLast4 === this.userRealInfo.phone_last4) {
      this.verified = true;
      return true;
    }
    return false;
  }
}

export class IntentRecognizer {
  ai: GoogleGenAI;

  constructor() {
    this.ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
  }

  async recognizeIntent(userInput: string, currentProductName: string): Promise<string> {
    const prompt = `
你是银行外呼系统的意图识别助手，仅需识别用户输入的意图，输出以下标签中的一个：
可选标签：identity_verify, product_advantage, switch_product, apply_product, transfer_human, reject, other

规则：
1. 若用户输入是身份核验相关（如报身份证/手机号后4位，或一串数字），输出identity_verify；
2. 若用户询问当前产品（${currentProductName}）的优势/好处/优点/详情，或使用代词（如“该产品”、“这个”、“介绍一下”），输出product_advantage；
3. 若用户要求切换产品（如“想了解容易借”“换个存款产品说说”“有没有其他产品”），输出switch_product；
4. 若用户表示想办理、购买、开通当前产品（如“我想办理这个”、“怎么买”、“我要开通”、“怎么弄”），输出apply_product；
5. 若用户要求转人工服务（如“转人工”、“人工客服”、“让真人接电话”），输出transfer_human；
6. 若用户明确拒绝沟通（如“不需要”“挂了”“没兴趣”），输出reject；
7. 其他情况输出other。

用户输入：${userInput}
意图标签：`;

    try {
      const response = await this.ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: prompt,
        config: {
          temperature: 0,
        }
      });
      const result = response.text?.trim() || "other";
      const validIntents = ["identity_verify", "product_advantage", "switch_product", "apply_product", "transfer_human", "reject", "other"];
      return validIntents.includes(result) ? result : "other";
    } catch (e) {
      console.error("意图识别出错：", e);
      return "other";
    }
  }
}

export class ConversationManager {
  products: Record<string, BankProduct>;
  currentProduct: BankProduct;
  scriptLib: ScriptLibrary;
  identityVerifier: IdentityVerifier;
  intentRecognizer: IntentRecognizer;
  sessionState: "init" | "verifying" | "communicating" | "ended";
  userRealInfo: any;
  verifyAttempts: number;

  constructor(userRealInfo: any) {
    this.products = {
      "周周盈": new TianTianYing(),
      "容易借": new RongEJie(),
      "巨好存": new ShengJinYouLi()
    };
    this.currentProduct = this.products["周周盈"];
    this.scriptLib = new ScriptLibrary();
    this.identityVerifier = new IdentityVerifier(userRealInfo);
    this.intentRecognizer = new IntentRecognizer();
    this.sessionState = "init";
    this.userRealInfo = userRealInfo;
    this.verifyAttempts = 0;
  }

  switchProduct(productName: string): boolean {
    if (this.products[productName]) {
      this.currentProduct = this.products[productName];
      return true;
    }
    return false;
  }

  extractProductName(userInput: string, currentProductName: string): string {
    const productNames = ["周周盈", "容易借", "巨好存"];
    for (const name of productNames) {
      if (userInput.includes(name)) {
        return name;
      }
    }
    if (userInput.includes("借款") || userInput.includes("借钱") || userInput.includes("贷款")) return "容易借";
    if (userInput.includes("存款") || userInput.includes("存钱")) return "巨好存";
    if (userInput.includes("理财") || userInput.includes("投资")) return "周周盈";
    
    const others = productNames.filter(n => n !== currentProductName);
    return others[0];
  }

  async handleUserInput(userInput: string): Promise<{ intent: string, response: string }> {
    if (this.sessionState === "ended") {
      return { intent: "reject", response: this.scriptLib.getScript("reject") };
    }

    const intent = await this.intentRecognizer.recognizeIntent(userInput, this.currentProduct.name);

    if (this.sessionState === "init" || this.sessionState === "verifying") {
      if (intent === "identity_verify") {
        const numbers = userInput.replace(/\D/g, '');
        let idLast4 = "";
        let phoneLast4 = "";
        
        if (numbers.length >= 8) {
            idLast4 = numbers.slice(0, 4);
            phoneLast4 = numbers.slice(4, 8);
        } else {
            // Try to extract from space separated like "1234 5678"
            const parts = userInput.split(/[\s,，]+/);
            if (parts.length >= 2) {
                idLast4 = parts[0].replace(/\D/g, '').slice(-4);
                phoneLast4 = parts[1].replace(/\D/g, '').slice(-4);
            }
        }

        if (this.identityVerifier.verify(idLast4, phoneLast4)) {
          this.sessionState = "communicating";
          this.verifyAttempts = 0;
          return {
            intent,
            response: this.scriptLib.getScript("identity_verify_success") + "\n\n" +
                      this.scriptLib.getScript("product_recommend_init", this.currentProduct)
          };
        } else {
          this.verifyAttempts++;
          const remaining = 3 - this.verifyAttempts;
          if (remaining <= 0) {
            this.sessionState = "ended";
            return { intent, response: this.scriptLib.getScript("identity_verify_max_fail") };
          }
          return { intent, response: this.scriptLib.getScript("identity_verify_fail", undefined, undefined, { remaining_attempts: remaining }) };
        }
      } else {
        return { intent, response: this.scriptLib.getScript("identity_verify_prompt") };
      }
    }

    if (this.sessionState === "communicating") {
      if (intent === "product_advantage") {
        return { intent, response: this.scriptLib.getScript("product_advantage", this.currentProduct) };
      } else if (intent === "switch_product") {
        const targetProduct = this.extractProductName(userInput, this.currentProduct.name);
        this.switchProduct(targetProduct);
        return { intent, response: this.scriptLib.getScript("switch_product", this.currentProduct) };
      } else if (intent === "apply_product") {
        this.sessionState = "ended";
        return { intent, response: this.scriptLib.getScript("apply_product", this.currentProduct) };
      } else if (intent === "transfer_human") {
        this.sessionState = "ended";
        return { intent, response: this.scriptLib.getScript("transfer_human") };
      } else if (intent === "reject") {
        this.sessionState = "ended";
        return { intent, response: this.scriptLib.getScript("reject") };
      } else {
        return { intent, response: this.scriptLib.getScript("other") };
      }
    }

    return { intent: "other", response: this.scriptLib.getScript("other") };
  }
}
