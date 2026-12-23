// Translates API response messages to Arabic when the client sends `Accept-Language: ar`.
// Static messages use a dictionary; messages with dynamic parts use regex patterns.

const dict = {
  'Account created successfully.': 'تم إنشاء حسابك بنجاح.',
  'An account with this email already exists.': 'يوجد حساب مسجّل بهذا البريد الإلكتروني بالفعل.',
  'Invalid email or password.': 'البريد الإلكتروني أو كلمة المرور غير صحيحة.',
  'Your account has been deactivated. Please contact support.': 'تم تعطيل حسابك. يرجى التواصل مع الدعم.',
  'Your account has been deactivated. Contact support for help.': 'تم تعطيل حسابك. يرجى التواصل مع الدعم.',
  'Logged in successfully.': 'تم تسجيل الدخول بنجاح.',
  'Logged out successfully.': 'تم تسجيل الخروج بنجاح.',
  'If an account with that email exists, password reset instructions have been prepared.': 'إذا كان هناك حساب بهذا البريد، فقد تم تجهيز تعليمات إعادة تعيين كلمة المرور.',
  'Reset token is invalid or has expired.': 'رمز إعادة التعيين غير صالح أو منتهي الصلاحية.',
  'Password has been reset successfully. You may now log in.': 'تمت إعادة تعيين كلمة المرور بنجاح. يمكنك تسجيل الدخول الآن.',
  'Authentication required. Please log in.': 'يلزم تسجيل الدخول للمتابعة.',
  'Authentication required.': 'يلزم تسجيل الدخول للمتابعة.',
  'Invalid or expired session token. Please log in again.': 'انتهت الجلسة أو أنها غير صالحة. يرجى تسجيل الدخول مجددًا.',
  'User account no longer exists.': 'حساب المستخدم لم يعد موجودًا.',
  'You do not have permission to perform this action.': 'ليست لديك صلاحية لتنفيذ هذا الإجراء.',
  'Validation failed': 'فشل التحقق من البيانات المدخلة',
  'Profile updated successfully.': 'تم تحديث الملف الشخصي بنجاح.',
  'Current password is incorrect.': 'كلمة المرور الحالية غير صحيحة.',
  'Password updated successfully.': 'تم تحديث كلمة المرور بنجاح.',
  'Address saved.': 'تم حفظ العنوان.',
  'Address not found.': 'لم يتم العثور على العنوان.',
  'Address updated.': 'تم تحديث العنوان.',
  'Address removed.': 'تم حذف العنوان.',
  'Product not found.': 'لم يتم العثور على المنتج.',
  'Product created successfully.': 'تم إنشاء المنتج بنجاح.',
  'Product updated successfully.': 'تم تحديث المنتج بنجاح.',
  'Product deleted successfully.': 'تم حذف المنتج بنجاح.',
  'Product is not available.': 'هذا المنتج غير متوفر.',
  'Added to cart.': 'تمت الإضافة إلى السلة.',
  'Cart updated.': 'تم تحديث السلة.',
  'Cart item not found.': 'لم يتم العثور على العنصر في السلة.',
  'Item removed from cart.': 'تمت إزالة المنتج من السلة.',
  'Cart cleared.': 'تم إفراغ السلة.',
  'Guest cart merged with your account.': 'تم دمج سلتك مع حسابك.',
  'Product ID is required.': 'معرّف المنتج مطلوب.',
  'Saved to wishlist.': 'تم الحفظ في المفضلة.',
  'Removed from wishlist.': 'تمت الإزالة من المفضلة.',
  'Please provide valid card details for simulated online payment.': 'يرجى إدخال بيانات بطاقة صحيحة للدفع التجريبي.',
  'Your shopping cart is empty.': 'سلة التسوق فارغة.',
  'Order placed successfully.': 'تم تقديم الطلب بنجاح.',
  'Order not found.': 'لم يتم العثور على الطلب.',
  'You do not have access to this order.': 'ليس لديك صلاحية الوصول إلى هذا الطلب.',
  'Only pending or confirmed orders can be cancelled.': 'يمكن إلغاء الطلبات قيد الانتظار أو المؤكدة فقط.',
  'Order cancelled and stock restored.': 'تم إلغاء الطلب وإعادة المخزون.',
  'Order updated successfully.': 'تم تحديث الطلب بنجاح.',
  'This order is not set to pay with Paymob.': 'هذا الطلب غير مخصص للدفع عبر باي موب.',
  'This order has already been paid.': 'تم دفع هذا الطلب بالفعل.',
  'Cannot pay for a cancelled order.': 'لا يمكن الدفع لطلب ملغي.',
  'Invalid Paymob HMAC signature.': 'توقيع الدفع غير صالح.',
  'Invalid coupon code.': 'رمز القسيمة غير صحيح.',
  'This coupon is no longer active.': 'هذه القسيمة لم تعد فعّالة.',
  'This coupon has expired.': 'انتهت صلاحية هذه القسيمة.',
  'This coupon has reached its usage limit.': 'بلغت هذه القسيمة حد الاستخدام الأقصى.',
  'Review submitted successfully.': 'تم إرسال تقييمك بنجاح. شكرًا لك!',
  'Welcome to Furnova! You are subscribed to our design journal and exclusive offers.': 'أهلًا بك في فورنوفا! تم اشتراكك في نشرتنا وعروضنا الحصرية.',
  'Too many authentication attempts. Please try again in 15 minutes.': 'محاولات كثيرة. يرجى المحاولة بعد 15 دقيقة.',
  'Too many requests from this IP. Please slow down.': 'طلبات كثيرة جدًا. يرجى التمهّل.',
  'Too many assistant messages. Please wait a few minutes before asking again.': 'أرسلت الكثير من الرسائل للمساعد. يرجى الانتظار بضع دقائق قبل المحاولة مجددًا.',
  'Message cannot be empty': 'لا يمكن أن تكون الرسالة فارغة',
  'Customer not found.': 'لم يتم العثور على العميل.',
  'Coupon not found.': 'لم يتم العثور على القسيمة.',
  'Category not found.': 'لم يتم العثور على القسم.',
  'Please select at least one image to upload.': 'يرجى اختيار صورة واحدة على الأقل للرفع.',
  'Images uploaded successfully.': 'تم رفع الصور بنجاح.',
  'Currency updated successfully.': 'تم تحديث العملة بنجاح.',
  'Currency not found.': 'لم يتم العثور على العملة.',
  'The base currency rate must stay at 1.': 'يجب أن يبقى سعر العملة الأساسية 1.',
  'The base currency cannot be disabled.': 'لا يمكن تعطيل العملة الأساسية.',
  'Exchange rate must be greater than 0': 'يجب أن يكون سعر الصرف أكبر من صفر',
  // validation details (zod)
  'Please enter a valid email address': 'يرجى إدخال بريد إلكتروني صحيح',
  'Password must be at least 8 characters': 'يجب ألا تقل كلمة المرور عن 8 أحرف',
  'New password must be at least 8 characters': 'يجب ألا تقل كلمة المرور الجديدة عن 8 أحرف',
  'First name is required': 'الاسم الأول مطلوب',
  'Last name is required': 'اسم العائلة مطلوب',
  'Password is required': 'كلمة المرور مطلوبة',
  'Review comment must be at least 5 characters': 'يجب ألا يقل التعليق عن 5 أحرف',
  'Valid email is required': 'البريد الإلكتروني الصحيح مطلوب',
  'Full name is required': 'الاسم الكامل مطلوب',
  'Phone number is required': 'رقم الهاتف مطلوب',
  'Street address is required': 'عنوان الشارع مطلوب',
  'City is required': 'المدينة مطلوبة',
  'Postal code is required': 'الرمز البريدي مطلوب',
};

const patterns = [
  [/^Route not found: (.*)$/, (_m, r) => `المسار غير موجود: ${r}`],
  [/^Only (\d+) item\(s\) available in stock\.$/, (_m, n) => `المتوفر في المخزون ${n} قطعة فقط.`],
  [/^Only (\d+) unit\(s\) available in stock\.$/, (_m, n) => `المتوفر في المخزون ${n} قطعة فقط.`],
  [/^Cannot exceed available stock of (\d+)\.$/, (_m, n) => `لا يمكن تجاوز المخزون المتاح (${n}).`],
  [/^"(.*)" is no longer available\.$/, (_m, n) => `المنتج "${n}" لم يعد متوفرًا.`],
  [/^Insufficient stock for "(.*)"\. Only (\d+) remaining\.$/, (_m, n, c) => `المخزون غير كافٍ للمنتج "${n}". المتبقي ${c} فقط.`],
  [/^"(.*)" just went out of stock\.$/, (_m, n) => `نفد المنتج "${n}" من المخزون للتو.`],
  [/^Minimum order amount of (.+) required for this coupon\.$/, (_m, a) => `الحد الأدنى للطلب لاستخدام هذه القسيمة هو ${a}.`],
  [/^Coupon "(.*)" applied!$/, (_m, c) => `تم تطبيق القسيمة "${c}"!`],
  [/^Customer account (activated|deactivated)\.$/, (_m, s) => (s === 'activated' ? 'تم تفعيل حساب العميل.' : 'تم تعطيل حساب العميل.')],
  [/^A record with this (.*) already exists\.$/, (_m, f) => `يوجد سجل بهذا الحقل (${f}) بالفعل.`],
  [/^File too large\. Maximum size is (\d+)MB\.$/, (_m, n) => `حجم الملف كبير جدًا. الحد الأقصى ${n} ميغابايت.`],
];

export function translateAr(text) {
  if (typeof text !== 'string') return text;
  if (dict[text]) return dict[text];
  for (const [re, fn] of patterns) {
    const m = text.match(re);
    if (m) return fn(...m);
  }
  return text;
}

export function languageMiddleware(req, res, next) {
  const lang = String(req.headers['accept-language'] || '').toLowerCase();
  req.lang = lang.startsWith('ar') ? 'ar' : 'en';
  if (req.lang === 'ar') {
    const original = res.json.bind(res);
    res.json = (body) => {
      if (body && typeof body === 'object' && !Array.isArray(body)) {
        if (body.message) body = { ...body, message: translateAr(body.message) };
        if (Array.isArray(body.details)) {
          body = { ...body, details: body.details.map((d) => ({ ...d, message: translateAr(d.message) })) };
        }
      }
      return original(body);
    };
  }
  next();
}
