const Anthropic = require('@anthropic-ai/sdk');
const OpenAI = require('openai');

class AIClient {
  constructor() {
    this.provider = process.env.USE_OPENAI === 'true' ? 'openai' : 'anthropic';
    
    // تهيئة Anthropic Claude
    if (this.provider === 'anthropic' && process.env.ANTHROPIC_API_KEY) {
      this.anthropic = new Anthropic({
        apiKey: process.env.ANTHROPIC_API_KEY
      });
      this.model = process.env.ANTHROPIC_MODEL || 'claude-3-5-sonnet-20241022';
      console.log('✅ Anthropic Claude initialized');
    }
    
    // تهيئة OpenAI (بديل)
    if (this.provider === 'openai' && process.env.OPENAI_API_KEY) {
      this.openai = new OpenAI({
        apiKey: process.env.OPENAI_API_KEY
      });
      this.model = process.env.OPENAI_MODEL || 'gpt-4o';
      console.log('✅ OpenAI initialized');
    }
    
    if (!this.anthropic && !this.openai) {
      console.warn('⚠️ No AI provider configured - AI features will be disabled');
    }
  }
  
  /**
   * استخراج بيانات الفاتورة من النص
   * 
   * كيفية الحصول على API:
   * 
   * 1. Anthropic Claude (الموصى به):
   *    - اذهب إلى: https://console.anthropic.com
   *    - سجل حساب جديد (ستحصل على $5 مجاني)
   *    - اذهب لـ "API Keys"
   *    - اضغط "Create Key"
   *    - انسخ المفتاح (يبدأ بـ sk-ant-)
   *    - التسعير: $3 لكل مليون token (~$0.01 لكل فاتورة)
   * 
   * 2. OpenAI (بديل):
   *    - اذهب إلى: https://platform.openai.com/signup
   *    - سجل حساب جديد ($5 مجاني)
   *    - اذهب لـ "API Keys"
   *    - اضغط "Create new secret key"
   *    - انسخ المفتاح (يبدأ بـ sk-)
   */
  async extractInvoiceData(ocrText) {
    if (!this.anthropic && !this.openai) {
      throw new Error('لا يوجد AI provider مفعّل - تحقق من ملف .env');
    }
    
    const prompt = this.buildExtractionPrompt(ocrText);
    
    try {
      let response;
      
      if (this.provider === 'anthropic') {
        response = await this.callClaude(prompt);
      } else {
        response = await this.callGPT(prompt);
      }
      
      // تحليل الاستجابة
      const extracted = this.parseAIResponse(response);
      console.log('✅ AI extraction successful');
      
      return extracted;
      
    } catch (error) {
      console.error('❌ AI extraction failed:', error.message);
      throw new Error('فشل في استخراج البيانات بالذكاء الاصطناعي: ' + error.message);
    }
  }
  
  /**
   * بناء البرومبت لاستخراج البيانات
   */
  buildExtractionPrompt(ocrText) {
    return `أنت مساعد متخصص في استخراج بيانات السيارات من فواتير المزادات الأمريكية (Copart و IAAI).

## النص المستخرج من الفاتورة:
${ocrText}

## المهمة:
استخرج البيانات التالية بدقة:

### 1. معلومات أساسية (إلزامية):
- VIN Number: رقم الهيكل (17 حرف/رقم بالضبط، بدون I, O, Q)
- Invoice Number: رقم الفاتورة
- Invoice Date: تاريخ الفاتورة (بصيغة MM/DD/YYYY)
- Auction House: اسم بيت المزاد (Copart أو IAAI)

### 2. معلومات المركبة:
- Year: سنة الصنع
- Make: الماركة (مثل Toyota, Ford, BMW...)
- Model: الموديل (مثل Camry, F-150, X5...)
- Body Style: نوع الهيكل (Sedan, SUV, Pickup, etc.)
- Color: اللون

### 3. معلومات المزاد:
- Lot Number: رقم القطعة في المزاد (8 أرقام غالباً)
- Sale Date: تاريخ البيع
- Sale Location: موقع المزاد
- Damage Type: نوع الضرر (Front End, Side, Hail, etc.)

### 4. المعلومات المالية:
- Sale Price: سعر البيع النهائي (بدون $ أو ,)
- Buyer Fee: رسوم المشتري
- Total Cost: التكلفة الإجمالية
- Currency: العملة (دائماً USD للمزادات الأمريكية)

### 5. معلومات إضافية:
- Odometer: عداد المسافات (بالأميال)
- Container Number: رقم الحاوية (إن وُجد)
- Title Status: حالة الملكية (Clean, Salvage, etc.)
- Keys Available: هل المفاتيح متوفرة (Yes/No)

## قواعد صارمة:
1. VIN يجب أن يكون 17 حرف/رقم بالضبط
2. لا تخمّن - إذا لم تجد معلومة، ضع null
3. التواريخ بصيغة MM/DD/YYYY
4. الأسعار أرقام فقط (بدون $ أو ,)
5. الأميال أرقام فقط

## الإخراج المطلوب:
أرجع JSON فقط بهذا الشكل بالضبط:

{
  "vin": "1HGBH41JXMN109186",
  "invoiceNumber": "12345678",
  "invoiceDate": "10/15/2024",
  "auctionHouse": "Copart",
  "year": 2020,
  "make": "Honda",
  "model": "Accord",
  "bodyStyle": "Sedan",
  "color": "Silver",
  "lotNumber": "45123456",
  "saleDate": "10/20/2024",
  "saleLocation": "Houston, TX",
  "damageType": "Front End",
  "salePrice": 12500.00,
  "buyerFee": 850.00,
  "totalCost": 13350.00,
  "currency": "USD",
  "odometer": 45000,
  "containerNumber": null,
  "titleStatus": "Salvage",
  "keysAvailable": "Yes"
}

لا تضف أي تعليقات أو نص إضافي - JSON فقط.`;
  }
  
  /**
   * استدعاء Claude API
   */
  async callClaude(prompt) {
    const message = await this.anthropic.messages.create({
      model: this.model,
      max_tokens: parseInt(process.env.ANTHROPIC_MAX_TOKENS) || 2048,
      messages: [{
        role: 'user',
        content: prompt
      }]
    });
    
    return message.content[0].text;
  }
  
  /**
   * استدعاء GPT API
   */
  async callGPT(prompt) {
    const completion = await this.openai.chat.completions.create({
      model: this.model,
      messages: [{
        role: 'system',
        content: 'أنت مساعد متخصص في استخراج بيانات من فواتير مزادات السيارات. أرجع JSON فقط.'
      }, {
        role: 'user',
        content: prompt
      }],
      response_format: { type: 'json_object' }
    });
    
    return completion.choices[0].message.content;
  }
  
  /**
   * تحليل استجابة AI
   */
  parseAIResponse(response) {
    try {
      // إزالة أي نص إضافي قبل/بعد JSON
      const jsonMatch = response.match(/\{[\s\S]*\}/);
      if (!jsonMatch) {
        throw new Error('لم يتم العثور على JSON في الاستجابة');
      }
      
      const data = JSON.parse(jsonMatch[0]);
      
      // التحقق من وجود VIN
      if (!data.vin || data.vin.length !== 17) {
        console.warn('⚠️ VIN غير صحيح من AI:', data.vin);
      }
      
      return data;
      
    } catch (error) {
      console.error('Failed to parse AI response:', error);
      console.error('Raw response:', response);
      throw new Error('فشل في تحليل استجابة AI');
    }
  }
  
  /**
   * تحسين البيانات المستخرجة
   */
  async enhanceData(rawData, ocrText) {
    const prompt = `لديك البيانات الأولية التالية المستخرجة من فاتورة:

${JSON.stringify(rawData, null, 2)}

والنص الأصلي:
${ocrText.substring(0, 2000)}...

المطلوب:
1. راجع البيانات وصحح أي أخطاء واضحة
2. املأ أي حقول ناقصة إن أمكن
3. تأكد من صحة VIN (17 حرف/رقم)
4. تأكد من منطقية التواريخ والأسعار

أرجع JSON محسّن بنفس البنية.`;
    
    try {
      let response;
      if (this.provider === 'anthropic') {
        response = await this.callClaude(prompt);
      } else {
        response = await this.callGPT(prompt);
      }
      
      return this.parseAIResponse(response);
    } catch (error) {
      console.error('Enhancement failed:', error);
      return rawData; // إرجاع البيانات الأصلية عند الفشل
    }
  }
  
  /**
   * اقتراح قيم بديلة عند عدم المطابقة
   */
  async suggestAlternatives(value, fieldName, allowedValues) {
    const prompt = `القيمة "${value}" للحقل "${fieldName}" غير موجودة في القائمة المسموح بها.

القيم المسموح بها:
${allowedValues.slice(0, 50).join(', ')}...

ما هي أقرب قيمة صحيحة من القائمة؟

أرجع JSON فقط:
{
  "suggestion": "القيمة المقترحة",
  "confidence": 0.95,
  "alternatives": ["بديل 1", "بديل 2", "بديل 3"]
}`;
    
    try {
      let response;
      if (this.provider === 'anthropic') {
        response = await this.callClaude(prompt);
      } else {
        response = await this.callGPT(prompt);
      }
      
      return this.parseAIResponse(response);
    } catch (error) {
      console.error('Suggestion failed:', error);
      return null;
    }
  }
  
  /**
   * استخراج بيانات من صورة مباشرة (GPT-4 Vision)
   */
  async extractFromImage(imagePath) {
    if (this.provider !== 'openai') {
      throw new Error('Image extraction يتطلب OpenAI GPT-4 Vision');
    }
    
    const fs = require('fs');
    const imageBuffer = fs.readFileSync(imagePath);
    const base64Image = imageBuffer.toString('base64');
    
    const response = await this.openai.chat.completions.create({
      model: 'gpt-4o',
      messages: [{
        role: 'user',
        content: [
          {
            type: 'text',
            text: 'استخرج بيانات الفاتورة من هذه الصورة وأرجع JSON بنفس البنية المطلوبة.'
          },
          {
            type: 'image_url',
            image_url: {
              url: `data:image/jpeg;base64,${base64Image}`
            }
          }
        ]
      }],
      max_tokens: 2048
    });
    
    return this.parseAIResponse(response.choices[0].message.content);
  }
}

module.exports = AIClient;