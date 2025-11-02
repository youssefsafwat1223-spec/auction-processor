# 🔑 دليل الحصول على API Keys - خطوة بخطوة

## 📑 جدول المحتويات

1. [NHTSA API (مجاني 100%)](#1-nhtsa-api---فك-تشفير-vin)
2. [Anthropic Claude API (موصى به)](#2-anthropic-claude-api---الذكاء-الاصطناعي)
3. [Google Vision API (اختياري)](#3-google-vision-api---ocr-محسّن)
4. [OpenAI GPT API (بديل)](#4-openai-gpt-api---بديل-لـclaude)

---

## 1. NHTSA API - فك تشفير VIN

### ✅ مجاني 100% - لا يحتاج تسجيل!

**الوصف:** API رسمي من وزارة النقل الأمريكية لفك تشفير VIN والحصول على مواصفات المركبة.

### المميزات:
- ✅ **مجاني تماماً**
- ✅ **بدون حدود استخدام**
- ✅ **لا يحتاج API Key**
- ✅ **بيانات رسمية ودقيقة**

### الاستخدام:
```javascript
// لا يحتاج إعداد - يعمل مباشرة!
const url = `https://vpic.nhtsa.dot.gov/api/vehicles/DecodeVin/${vin}?format=json`;
```

### في ملف `.env`:
```env
NHTSA_API_URL=https://vpic.nhtsa.dot.gov/api
# لا يحتاج API Key
```

### الموقع الرسمي:
🌐 https://vpic.nhtsa.dot.gov/api/

### التوثيق:
📖 https://vpic.nhtsa.dot.gov/api/Home/Index/FAQ

---

## 2. Anthropic Claude API - الذكاء الاصطناعي

### 🤖 موصى به للدقة العالية

**الوصف:** ذكاء اصطناعي متقدم لاستخراج البيانات من النصوص غير المنظمة.

### المميزات:
- ✅ $5 مجاني عند التسجيل
- ✅ دقة عالية جداً
- ✅ يفهم السياق والعلاقات
- ✅ أسرع من GPT في معظم الحالات

### خطوات الحصول على API:

#### 1. التسجيل (دقيقتان)
```
🌐 افتح: https://console.anthropic.com
📝 اضغط "Sign Up"
📧 أدخل بريدك الإلكتروني
🔒 أنشئ كلمة مرور
✅ فعّل الحساب من بريدك
```

#### 2. إنشاء API Key (30 ثانية)
```
1. سجل الدخول إلى: https://console.anthropic.com
2. اضغط على "API Keys" في القائمة الجانبية
3. اضغط "Create Key"
4. أدخل اسم للمفتاح (مثل: "AuctionProcessor")
5. اضغط "Create"
6. **انسخ المفتاح فوراً** (لن تراه مرة أخرى!)
```

**شكل المفتاح:**
```
sk-ant-api03-XXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXX
```

#### 3. الإعداد في `.env`:
```env
ANTHROPIC_API_KEY=sk-ant-api03-YOUR_KEY_HERE
ANTHROPIC_MODEL=claude-3-5-sonnet-20241022
ANTHROPIC_MAX_TOKENS=2048
```

### التسعير:

| Model | Input | Output | التكلفة/فاتورة |
|-------|-------|--------|----------------|
| Claude Sonnet 4 | $3/M tokens | $15/M tokens | ~$0.01 |
| Claude Opus 4 | $15/M tokens | $75/M tokens | ~$0.05 |

**الرصيد المجاني:**
- $5 عند التسجيل
- يكفي لحوالي **500 فاتورة**

### التحقق من الرصيد:
```
🌐 https://console.anthropic.com
📊 اضغط "Usage" في القائمة
```

### الموقع الرسمي:
🌐 https://console.anthropic.com

### التوثيق:
📖 https://docs.anthropic.com/claude/reference/getting-started-with-the-api

---

## 3. Google Vision API - OCR محسّن

### 👁️ اختياري - لتحسين دقة OCR

**الوصف:** خدمة OCR قوية من Google تدعم أكثر من 50 لغة وتتعامل مع النصوص المشوشة.

### المميزات:
- ✅ أول 1000 صفحة/شهر **مجاني**
- ✅ دقة أعلى من Tesseract
- ✅ يدعم العربية والإنجليزية
- ✅ يتعامل مع الصور المنخفضة الجودة

### خطوات الحصول على API:

#### 1. إنشاء حساب Google Cloud (3 دقائق)
```
🌐 افتح: https://console.cloud.google.com
📝 سجل دخول بحساب Google
🆓 احصل على $300 رصيد مجاني (Trial)
💳 أضف بطاقة ائتمان (لن يتم الخصم في الفترة المجانية)
```

#### 2. إنشاء مشروع (دقيقة واحدة)
```
1. في لوحة التحكم، اضغط "Select a project"
2. اضغط "New Project"
3. اسم المشروع: "AuctionProcessor"
4. اضغط "Create"
5. انتظر حتى يتم إنشاء المشروع
```

#### 3. تفعيل Vision API (دقيقة واحدة)
```
1. في شريط البحث اكتب: "Cloud Vision API"
2. اضغط على النتيجة الأولى
3. اضغط "Enable"
4. انتظر حتى يتم التفعيل
```

#### 4. إنشاء API Key (دقيقتان)
```
1. اذهب إلى: APIs & Services > Credentials
2. اضغط "Create Credentials"
3. اختر "API Key"
4. **انسخ المفتاح**
5. (اختياري) اضغط "Restrict Key" لتأمين المفتاح:
   - API restrictions: اختر "Cloud Vision API"
   - اضغط "Save"
```

**شكل المفتاح:**
```
AIzaSyXXXXXXXXXXXXXXXXXXXXXXXXXXXXXX
```

#### 5. الإعداد في `.env`:
```env
GOOGLE_VISION_API_KEY=AIzaSyXXXXXXXXXXXXXXXXXXXXXXXXXX
GOOGLE_VISION_ENABLED=true
```

### التسعير:

| الكمية | السعر |
|--------|-------|
| 0 - 1,000 / شهر | **مجاني** |
| 1,001 - 5,000,000 | $1.50 / 1000 صفحة |
| 5,000,001+ | $0.60 / 1000 صفحة |

**مثال:**
- 100 فاتورة/شهر = **مجاني**
- 2000 فاتورة/شهر = $1.50

### التحقق من الاستخدام:
```
🌐 https://console.cloud.google.com
📊 اذهب إلى: Billing > Reports
```

### الموقع الرسمي:
🌐 https://cloud.google.com/vision

### التوثيق:
📖 https://cloud.google.com/vision/docs/ocr

---

## 4. OpenAI GPT API - بديل لـClaude

### 🧠 بديل قوي للذكاء الاصطناعي

**الوصف:** الذكاء الاصطناعي من OpenAI، يدعم الصور مباشرة (GPT-4 Vision).

### المميزات:
- ✅ $5 مجاني عند التسجيل
- ✅ GPT-4o يدعم الصور مباشرة
- ✅ واجهة سهلة
- ✅ دقة عالية

### خطوات الحصول على API:

#### 1. التسجيل (دقيقتان)
```
🌐 افتح: https://platform.openai.com/signup
📝 سجل بالبريد الإلكتروني أو Google
📧 فعّل الحساب
💳 أضف طريقة دفع ($5 مجاني)
```

#### 2. إنشاء API Key (30 ثانية)
```
1. سجل دخول: https://platform.openai.com
2. اضغط على أيقونة الملف الشخصي (أعلى يمين)
3. اختر "View API Keys"
4. اضغط "Create new secret key"
5. أدخل اسم (مثل: "AuctionProcessor")
6. **انسخ المفتاح فوراً**
```

**شكل المفتاح:**
```
sk-XXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXX
```

#### 3. الإعداد في `.env`:
```env
OPENAI_API_KEY=sk-YOUR_KEY_HERE
OPENAI_MODEL=gpt-4o
USE_OPENAI=true  # لاستخدامه بدلاً من Claude
```

### التسعير:

| Model | Input | Output | التكلفة/فاتورة |
|-------|-------|--------|----------------|
| GPT-4o | $2.50/M tokens | $10/M tokens | ~$0.01 |
| GPT-4o-mini | $0.15/M tokens | $0.60/M tokens | ~$0.001 |
| GPT-4 Turbo | $10/M tokens | $30/M tokens | ~$0.04 |

**الرصيد المجاني:**
- $5 عند التسجيل
- يكفي لحوالي **500 فاتورة** (GPT-4o)

### التحقق من الرصيد:
```
🌐 https://platform.openai.com/account/usage
```

### الموقع الرسمي:
🌐 https://platform.openai.com

### التوثيق:
📖 https://platform.openai.com/docs/api-reference

---

## 🔒 نصائح الأمان

### 1. حماية المفاتيح:
```bash
# ❌ لا تفعل هذا أبداً
git add .env
git commit -m "Added API keys"

# ✅ تأكد من وجود .env في .gitignore
echo ".env" >> .gitignore
```

### 2. تقييد الوصول:
- ✅ في Google Cloud: قيّد API Key لـVision API فقط
- ✅ في OpenAI: قيّد الصلاحيات حسب الحاجة
- ✅ في Claude: راقب الاستخدام بانتظام

### 3. تدوير المفاتيح:
```
🔄 غيّر المفاتيح كل 3-6 أشهر
🔄 إذا تم تسريب مفتاح، احذفه فوراً وأنشئ جديد
```

---

## 📊 مقارنة سريعة

| API | التكلفة | الدقة | السرعة | الصعوبة |
|-----|---------|-------|---------|---------|
| **NHTSA** | مجاني | عالية | سريع | سهل ⭐ |
| **Tesseract** | مجاني | متوسطة | سريع | سهل ⭐ |
| **Claude** | $0.01/فاتورة | عالية جداً | سريع | سهل ⭐⭐ |
| **GPT-4o** | $0.01/فاتورة | عالية | متوسط | سهل ⭐⭐ |
| **Google Vision** | مجاني (1000) | عالية | سريع | متوسط ⭐⭐⭐ |

---

## 🆘 مشاكل شائعة

### Claude: "Invalid API key"
```
✅ تأكد من نسخ المفتاح كاملاً (بدون مسافات)
✅ تأكد أنه يبدأ بـ sk-ant-
✅ أنشئ مفتاح جديد من Console
```

### Google Vision: "API not enabled"
```
✅ تأكد من تفعيل Cloud Vision API
✅ تأكد من اختيار المشروع الصحيح
✅ انتظر 5 دقائق بعد التفعيل
```

### OpenAI: "Rate limit exceeded"
```
✅ انتظر دقيقة وحاول مرة أخرى
✅ قلل عدد الطلبات المتزامنة
✅ ترقية إلى خطة مدفوعة
```

---

## ✅ Checklist التأكد

قبل البدء، تأكد من:

- [ ] حصلت على NHTSA URL (مجاني - لا يحتاج شيء)
- [ ] حصلت على Claude API Key أو OpenAI Key
- [ ] (اختياري) حصلت على Google Vision Key
- [ ] نسخت المفاتيح في `.env`
- [ ] أضفت `.env` إلى `.gitignore`
- [ ] اختبرت الاتصال

---

**الآن أنت جاهز تماماً! 🎉**

ارجع إلى [README.md](README.md) لإكمال الإعداد.