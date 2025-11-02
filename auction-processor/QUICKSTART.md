# ⚡ دليل البدء السريع - 5 دقائق

## الخطوة 1: التثبيت (دقيقتان)

```bash
# استنساخ المشروع
git clone https://github.com/yourusername/auction-processor.git
cd auction-processor

# تثبيت التبعيات
npm install
```

---

## الخطوة 2: الحصول على API مجاني (دقيقة واحدة)

### Anthropic Claude (موصى به):
1. 🌐 افتح: https://console.anthropic.com
2. 📝 سجل حساب (بريد إلكتروني فقط)
3. 🎉 احصل على $5 مجاني
4. 🔑 انسخ API Key من "API Keys"

---

## الخطوة 3: الإعداد (دقيقة واحدة)

```bash
# انسخ ملف الإعدادات
cp .env.example .env

# افتح الملف
nano .env  # أو أي محرر
```

**عبّئ هذا السطر فقط:**
```env
ANTHROPIC_API_KEY=sk-ant-YOUR_KEY_HERE
```

**الباقي اتركه كما هو!**

---

## الخطوة 4: ضع القالب (30 ثانية)

```bash
# ضع Template.xlsx في:
assets/Template.xlsx
```

---

## الخطوة 5: التشغيل (30 ثانية)

```bash
npm run dev
```

**سيفتح التطبيق تلقائياً! 🎉**

---

## الاستخدام الأول:

1. **اسحب فاتورة PDF** إلى المنطقة المخصصة
2. **اضغط "معالجة"**
3. **انتظر 30-60 ثانية**
4. **راجع النتائج**
5. **اضغط "تصدير Excel"**

**تم! ✅**

---

## 🆘 مشكلة؟

### التطبيق لا يفتح:
```bash
# تأكد من تثبيت Node.js
node --version  # يجب أن يكون v18+

# أعد التثبيت
rm -rf node_modules
npm install
```

### OCR لا يعمل:
```bash
# ثبّت Tesseract
# Windows:
choco install tesseract

# macOS:
brew install tesseract

# Linux:
sudo apt-get install tesseract-ocr
```

### AI لا يعمل:
- ✅ تأكد من نسخ API Key بشكل صحيح (بدون مسافات)
- ✅ تحقق من الرصيد: https://console.anthropic.com
- ✅ جرب OpenAI بدلاً منه (نفس الخطوات)

---

## 💡 نصائح سريعة:

### للحصول على أفضل نتائج:
- ✅ استخدم فواتير واضحة (ليست مصورة من زاوية)
- ✅ دقة 300 DPI أو أعلى
- ✅ ملفات PDF أفضل من الصور

### لتوفير التكاليف:
- ✅ استخدم Tesseract فقط (مجاني لكن أقل دقة)
- ✅ فعّل AI فقط للفواتير الصعبة
- ✅ أول 1000 فاتورة/شهر بـGoogle Vision مجانية

---

## 📊 ماذا بعد؟

اقرأ [README.md](README.md) الكامل لفهم:
- جميع المميزات
- الإعدادات المتقدمة
- حل المشاكل التفصيلي
- التحسينات والتخصيص

---

**الآن أنت جاهز! 🚀**

معالجة سعيدة! Happy Processing!