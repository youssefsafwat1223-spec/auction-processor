# 🚗 AuctionProcessor - معالج فواتير مزادات السيارات

نظام متكامل لمعالجة فواتير مزادات السيارات الأمريكية (Copart & IAAI) تلقائياً باستخدام OCR والذكاء الاصطناعي.

---

## 📋 المحتويات

1. [المميزات](#المميزات)
2. [متطلبات التشغيل](#متطلبات-التشغيل)
3. [التثبيت](#التثبيت)
4. [الحصول على API Keys](#الحصول-على-api-keys)
5. [الإعداد والتشغيل](#الإعداد-والتشغيل)
6. [الاستخدام](#الاستخدام)
7. [حل المشاكل](#حل-المشاكل)

---

## ✨ المميزات

### الوظائف الأساسية:
- ✅ استخراج VIN تلقائياً من PDF/صور الفواتير
- ✅ فك تشفير VIN والحصول على مواصفات المركبة (مجاني عبر NHTSA)
- ✅ جلب صور المركبة من Copart/IAAI
- ✅ تعبئة ملف Excel (Template.xlsx) تلقائياً
- ✅ التحقق الصارم من البيانات (مطابقة حرفية للقوائم)
- ✅ احترام العلاقات (Brand → Model → Type)
- ✅ تحويل الوحدات (lbs → kg، تواريخ...)
- ✅ إنشاء تقرير PDF بالصور والبيانات
- ✅ معالجة دفعات متعددة

### تقنيات متقدمة:
- 🤖 OCR محلي (Tesseract) + خيار Google Vision
- 🧠 ذكاء اصطناعي (Claude/GPT) لاستخراج البيانات
- 🌐 Web Scraping قانوني للبيانات العامة
- 🔒 حماية API Keys بالتشفير
- 📊 واجهة مستخدم حديثة وسهلة

---

## 💻 متطلبات التشغيل

### نظام التشغيل:
- Windows 10/11 (64-bit)
- macOS 11+ (Intel/Apple Silicon)

### البرامج المطلوبة:
```bash
Node.js v18+
npm v9+
Python 3.8+ (للـOCR)
```

### المساحة:
- 500 MB للبرنامج
- 2 GB للتبعيات

---

## 🔧 التثبيت

### 1. تحميل المشروع

```bash
# استنساخ المشروع
git clone https://github.com/yourusername/auction-processor.git
cd auction-processor

# تثبيت التبعيات
npm install
```

### 2. تثبيت Tesseract OCR

#### Windows:
```bash
# تحميل المثبت من:
https://github.com/UB-Mannheim/tesseract/wiki

# أو باستخدام Chocolatey:
choco install tesseract

# إضافة للـPATH:
C:\Program Files\Tesseract-OCR
```

#### macOS:
```bash
brew install tesseract
brew install tesseract-lang  # للغة العربية
```

#### Linux:
```bash
sudo apt-get install tesseract-ocr
sudo apt-get install tesseract-ocr-ara  # العربية
```

---

## 🔑 الحصول على API Keys

### 1. NHTSA API (فك تشفير VIN) - مجاني 100%

**لا يحتاج تسجيل!** يعمل مباشرة.

```
الموقع: https://vpic.nhtsa.dot.gov/api/
التكلفة: مجاني تماماً
الحد الأقصى: بدون حدود
```

---

### 2. Anthropic Claude API (الذكاء الاصطناعي) - موصى به

#### الخطوات:
1. اذهب إلى: **https://console.anthropic.com**
2. اضغط "Sign Up" وسجل حساب جديد
3. ستحصل على **$5 مجاني** عند التسجيل
4. اذهب إلى "API Keys"
5. اضغط "Create Key"
6. **انسخ المفتاح** (يبدأ بـ `sk-ant-...`)

#### التسعير:
```
Model: claude-3-5-sonnet-20241022
Input: $3 لكل مليون token
Output: $15 لكل مليون token

التكلفة المتوقعة لكل فاتورة: ~$0.01
```

#### في ملف `.env`:
```env
ANTHROPIC_API_KEY=sk-ant-api03-YOUR_KEY_HERE
ANTHROPIC_MODEL=claude-3-5-sonnet-20241022
```

---

### 3. Google Cloud Vision API (OCR محسّن) - اختياري

#### الخطوات:
1. اذهب إلى: **https://console.cloud.google.com**
2. أنشئ مشروع جديد: "Create Project"
3. فعّل Vision API:
   - ابحث عن "Cloud Vision API"
   - اضغط "Enable"
4. أنشئ API Key:
   - اذهب لـ "APIs & Services" > "Credentials"
   - اضغط "Create Credentials" > "API Key"
   - **انسخ المفتاح**

#### التسعير:
```
أول 1000 صفحة/شهر: مجاني
1001-5,000,000: $1.50 لكل 1000 صفحة
```

#### في ملف `.env`:
```env
GOOGLE_VISION_API_KEY=AIzaSyXXXXXXXXXXXXXXXXXX
GOOGLE_VISION_ENABLED=true
```

---

### 4. OpenAI GPT API (بديل لـClaude) - اختياري

#### الخطوات:
1. اذهب إلى: **https://platform.openai.com/signup**
2. سجل حساب جديد (ستحصل على $5 مجاني)
3. اذهب إلى "API Keys"
4. اضغط "Create new secret key"
5. **انسخ المفتاح** (يبدأ بـ `sk-...`)

#### التسعير:
```
Model: gpt-4o
Input: $2.50 لكل مليون token
Output: $10 لكل مليون token
```

#### في ملف `.env`:
```env
OPENAI_API_KEY=sk-YOUR_KEY_HERE
OPENAI_MODEL=gpt-4o
USE_OPENAI=true  # بدلاً من Claude
```

---

## ⚙️ الإعداد والتشغيل

### 1. إعداد ملف `.env`

```bash
# انسخ ملف المثال
cp .env.example .env

# افتح الملف وعبّئ المفاتيح
nano .env  # أو أي محرر نصوص
```

#### الحد الأدنى للتشغيل (مجاني):
```env
# NHTSA (مجاني - لا يحتاج مفتاح)
NHTSA_API_URL=https://vpic.nhtsa.dot.gov/api

# Tesseract (محلي - مجاني)
TESSERACT_LANG=eng+ara
GOOGLE_VISION_ENABLED=false

# بدون AI (استخراج يدوي/بسيط)
# يمكن تشغيل البرنامج بدون Claude/GPT
```

#### التكوين الموصى به:
```env
# NHTSA API
NHTSA_API_URL=https://vpic.nhtsa.dot.gov/api

# Claude AI
ANTHROPIC_API_KEY=sk-ant-YOUR_KEY_HERE
ANTHROPIC_MODEL=claude-3-5-sonnet-20241022

# Google Vision (اختياري)
GOOGLE_VISION_ENABLED=false

# Scraping
SCRAPING_RATE_LIMIT=3000
SCRAPING_HEADLESS=true
```

---

### 2. وضع ملف القالب

```bash
# ضع Template.xlsx في:
assets/Template.xlsx
```

**ملاحظة:** القالب يجب أن يحتوي على:
- Sheet1: "Template" (الحقول)
- Sheet2: "VehData" (القوائم والعلاقات)

---

### 3. التشغيل

#### Development Mode:
```bash
npm run dev
```

#### Production Mode:
```bash
# Build
npm run build

# Run
npm start
```

---

## 📖 الاستخدام

### 1. رفع الفواتير

1. افتح التطبيق
2. اسحب ملفات PDF/صور الفواتير إلى المنطقة المخصصة
3. أو اضغط على المنطقة لاختيار الملفات

**الصيغ المدعومة:**
- PDF
- JPG/JPEG
- PNG
- TIFF

---

### 2. المعالجة التلقائية

اضغط على "معالجة X فاتورة" وانتظر:

```
خطوات المعالجة:
1. OCR: قراءة النص من الفاتورة
2. AI: تحليل واستخراج البيانات
3. VIN Decode: فك تشفير VIN عبر NHTSA
4. Scraping: جلب الصور من Copart/IAAI
5. Normalization: تطبيع البيانات
6. Validation: التحقق من المطابقة للقوائم
```

---

### 3. المراجعة والتعديل

- ستظهر النتائج في القائمة الجانبية
- ✅ علامة خضراء = نجاح
- ❌ علامة حمراء = خطأ

**مراجعة البيانات:**
- الحقول **الحمراء**: تحتاج تصحيح (قيمة غير مطابقة)
- الحقول **العادية**: صحيحة ومطابقة

**التعديل:**
- اضغط على أي حقل للتعديل
- ستظهر قائمة بالقيم المسموح بها فقط
- لا يمكن إدخال قيمة خارج القوائم

---

### 4. التصدير

#### تصدير Excel:
```
1. اضغط "تصدير Excel"
2. اختر مجلد الحفظ
3. سيتم إنشاء ملف مطابق تماماً للقالب
```

#### إنشاء تقرير PDF:
```
1. اضغط "إنشاء تقرير PDF"
2. التقرير يتضمن:
   - جميع البيانات
   - صور المركبة
   - معلومات المزاد
   - المراجع
```

---

## 🐛 حل المشاكل

### مشكلة: VIN غير صحيح

**الأسباب:**
- OCR فشل في القراءة الصحيحة
- الفاتورة مشوشة أو منخفضة الجودة

**الحل:**
1. راجع VIN يدوياً من الفاتورة الأصلية
2. أدخله يدوياً في الحقل
3. أو استخدم Google Vision بدلاً من Tesseract:
   ```env
   GOOGLE_VISION_ENABLED=true
   ```

---

### مشكلة: "القيمة غير موجودة في القائمة"

**السبب:** البيانات المستخرجة لا تطابق حرفياً القوائم في VehData

**الحل:**
1. راجع الحقل الأحمر
2. اختر القيمة الصحيحة من القائمة المنسدلة
3. أو أضف القيمة إلى VehData إذا كانت جديدة وصحيحة

---

### مشكلة: فشل جلب الصور من Copart/IAAI

**الأسباب:**
- الموقع محجوب أو بطيء
- VIN غير موجود في المزاد
- تغير في تصميم الموقع

**الحل:**
1. تأكد من اتصال الإنترنت
2. جرب مرة أخرى بعد قليل
3. أو حمّل الصور يدوياً وأرفقها

---

### مشكلة: "AI extraction failed"

**الأسباب:**
- API Key خاطئ أو منتهي
- نفد الرصيد المجاني
- مشكلة في الاتصال

**الحل:**
1. تحقق من صحة ANTHROPIC_API_KEY في `.env`
2. تحقق من الرصيد: https://console.anthropic.com
3. أو استخدم OpenAI بدلاً منه
4. أو أدخل البيانات يدوياً (البرنامج يعمل بدون AI)

---

### مشكلة: Tesseract لا يعمل

**Windows:**
```bash
# تأكد من إضافته للـPATH
set PATH=%PATH%;C:\Program Files\Tesseract-OCR

# أو أعد تثبيته
```

**macOS/Linux:**
```bash
# أعد التثبيت
brew reinstall tesseract  # macOS
sudo apt-get install --reinstall tesseract-ocr  # Linux
```

---

## 📦 بناء التطبيق للتوزيع

### Windows:
```bash
npm run build:win
```
الناتج: `dist/AuctionProcessor Setup.exe`

### macOS:
```bash
npm run build:mac
```
الناتج: `dist/AuctionProcessor.dmg`

---

## 📊 ملخص التكاليف

| الخدمة | الحد المجاني | التكلفة بعد المجاني |
|--------|--------------|---------------------|
| **NHTSA** | غير محدود | مجاني دائماً |
| **Tesseract** | محلي | مجاني دائماً |
| **Google Vision** | 1000 صفحة/شهر | $1.50/1000 صفحة |
| **Claude** | $5 عند التسجيل | ~$0.01/فاتورة |
| **OpenAI** | $5 عند التسجيل | ~$0.01/فاتورة |

**السيناريو المثالي (100 فاتورة/شهر):**
- NHTSA + Tesseract: **$0** (مجاني تماماً)
- مع Claude AI: **~$1** شهرياً
- مع Google Vision + Claude: **~$1.15** شهرياً

---

## 🔐 الأمان

- ✅ جميع API Keys مشفرة محلياً
- ✅ لا يتم إرسال بيانات لخوادم خارجية (إلا APIs المصرح بها)
- ✅ المعالجة محلية قدر الإمكان
- ✅ الصور تُحذف تلقائياً بعد المعالجة (اختياري)

---

## 📞 الدعم

إذا واجهت أي مشكلة:

1. راجع [حل المشاكل](#حل-المشاكل)
2. تحقق من السجلات: `logs/app.log`
3. افتح Issue على GitHub

---

## 📄 الترخيص

MIT License - استخدم البرنامج بحرية في مشاريعك التجارية والشخصية.

---

## 🙏 الشكر

- NHTSA لـAPI المجاني
- Anthropic و OpenAI للذكاء الاصطناعي
- مجتمع Open Source

---

**🚗 معالجة سعيدة! Happy Processing!**