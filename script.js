import { initializeApp } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-app.js";
import { getFirestore, collection, addDoc, query, orderBy, onSnapshot, doc, deleteDoc, serverTimestamp } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore.js";
import { getAuth, onAuthStateChanged, signOut, GoogleAuthProvider, signInWithPopup } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-auth.js";

// --- إعدادات Firebase ---
const firebaseConfig = {
    apiKey: "AIzaSyCW4TMbbcwnpz1CwQ2h9VFiykqnjGbpnvQ",
    authDomain: "jori-site.firebaseapp.com",
    projectId: "jori-site",
    storageBucket: "jori-site.appspot.com",
    messagingSenderId: "344188950393",
    appId: "1:344188950393:web:c923134435778c62f541a8"
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);
const auth = getAuth(app);
const provider = new GoogleAuthProvider();
provider.setCustomParameters({ prompt: 'select_account' });

const ADMIN_EMAIL = "nllio1721@gmail.com";

// --- تهيئة EmailJS ---
(function() {
    if (typeof emailjs !== 'undefined') {
        emailjs.init("vJxG2maud08CBopXQ"); 
    }
})();

// --- نظام تسجيل الدخول ---
window.handleAuth = async () => {
    if (auth.currentUser) {
        if (confirm("هل تريدين تسجيل الخروج؟")) {
            await signOut(auth).then(() => { window.location.reload(); });
        }
    } else {
        try { await signInWithPopup(auth, provider); } 
        catch (e) { 
            if (e.code === 'auth/popup-blocked') alert("يرجى السماح بالنوافذ المنبثقة من إعدادات المتصفح");
            else alert("خطأ في تسجيل الدخول: " + e.message);
        }
    }
};

onAuthStateChanged(auth, (user) => {
    const authBtn = document.getElementById('auth-header-btn');
    const adminIcon = document.getElementById('admin-icon-btn');
    const trialLock = document.getElementById('free-trial-lock-message');

    if (authBtn) {
        authBtn.innerText = user ? "تسجيل الخروج" : "تسجيل الدخول";
        authBtn.onclick = window.handleAuth;
    }

    if (user) trialLock?.classList.add('hidden');
    else trialLock?.classList.remove('hidden');

    if (user && user.email === ADMIN_EMAIL) {
        if (adminIcon) { 
            adminIcon.classList.remove('hidden'); 
            adminIcon.onclick = window.toggleDashboard; 
        }
    } else {
        if (adminIcon) adminIcon.classList.add('hidden');
    }
});

// --- التحكم في لوحة الأدمن ---
window.toggleDashboard = () => document.getElementById('admin-dashboard')?.classList.toggle('hidden');
document.getElementById('close-admin-btn')?.addEventListener('click', window.toggleDashboard);

window.deleteEntry = async (col, id) => {
    if (confirm("هل أنتِ متأكدة من الحذف؟")) {
        try { await deleteDoc(doc(db, col, id)); } 
        catch (e) { alert("حدث خطأ أثناء الحذف"); }
    }
};

// --- دالة نشر "تجربة متدربة" (التقييمات) ---
window.publishReview = async () => {
    const name = document.getElementById('reviewer-name').value.trim();
    const track = document.getElementById('reviewer-track').value;
    const text = document.getElementById('reviewer-text').value.trim();

    if (!name || !track || !text) return alert("أكملي بيانات التجربة أولاً");

    try {
        await addDoc(collection(db, "reviews"), {
            studentName: name,
            track: track,
            content: text,
            createdAt: serverTimestamp()
        });
        alert("تم نشر تجربتك بنجاح ✨");
        document.getElementById('reviewer-name').value = "";
        document.getElementById('reviewer-track').value = "";
        document.getElementById('reviewer-text').value = "";
    } catch (e) {
        alert("فشل النشر، حاولي مرة أخرى");
    }
};

// --- إعداد إرسال بيانات لوحة التحكم ---
const setupAdminBtn = (btnId, colName, dataFn, successMsg) => {
    document.getElementById(btnId)?.addEventListener('click', async () => {
        const data = dataFn();
        if (!data) return;
        try {
            await addDoc(collection(db, colName), { ...data, createdAt: serverTimestamp() });
            alert(successMsg);
            // تفريغ الحقول بعد النجاح
            if(btnId === 'add-result-btn') {
                document.getElementById('admin-result-url').value = "";
                document.getElementById('admin-result-note').value = "";
            }
            if(btnId === 'add-honor-btn') document.getElementById('honored-name').value = "";
            if(btnId === 'add-star-btn') document.getElementById('star-name').value = "";
        } catch (e) { alert("فشل في الإضافة: تأكدي من تسجيل الدخول كأدمن"); }
    });
};

// ربط أزرار الإدارة
setupAdminBtn('add-ann-btn', 'announcements', () => {
    const title = document.getElementById('admin-ann-title').value;
    const desc = document.getElementById('admin-ann-desc').value;
    return title ? { title, desc } : alert("اكتبي العنوان");
}, "تم النشر ✅");

setupAdminBtn('add-result-btn', 'results', () => {
    let url = document.getElementById('admin-result-url').value.trim();
    const note = document.getElementById('admin-result-note')?.value || "";
    if (url.includes('[img]')) url = url.split('[img]')[1].split('[/img]')[0];
    return url ? { imageUrl: url, note } : alert("أدخلي رابط الصورة المباشر");
}, "تم نشر النتيجة ✅");

// إضافة المتميزات والنجوم
setupAdminBtn('add-honor-btn', 'honors', () => {
    const name = document.getElementById('honored-name').value.trim();
    return name ? { name } : alert("اكتبي اسم المتميزة");
}, "تمت إضافة المتميزة 💎");

setupAdminBtn('add-star-btn', 'stars', () => {
    const name = document.getElementById('star-name').value.trim();
    return name ? { name } : alert("اكتبي اسم النجمة");
}, "تم تتويج النجمة ⭐");


// --- عرض البيانات (Real-time Listening) ---
function listenTo(col, containerId, template) {
    const c = document.getElementById(containerId);
    if (!c) return;
    onSnapshot(query(collection(db, col), orderBy("createdAt", "desc")), (snap) => {
        c.innerHTML = "";
        const isAdmin = auth.currentUser?.email === ADMIN_EMAIL;
        snap.forEach(docSnap => { c.innerHTML += template(docSnap.data(), docSnap.id, isAdmin); });
    });
}

function initApp() {
    // 1. الإعلانات
    listenTo("announcements", "announcements-list", (d, id, isAdmin) => `
        <div class="bg-white p-4 rounded-3xl border mb-2 text-right">
            <h4 class="font-bold">${d.title}</h4>
            <p class="text-sm text-gray-500">${d.desc || ''}</p>
            ${isAdmin ? `<button onclick="deleteEntry('announcements','${id}')" class="text-red-500 text-[10px]">حذف</button>`:''}
        </div>`);

    // 2. ثمار المتدربات (Masonry)
    listenTo("results", "results-display", (d, id, isAdmin) => `
        <div class="result-item-wrapper">
            <div class="result-card-inner">
                <img src="${d.imageUrl}" loading="lazy" onerror="this.parentElement.parentElement.style.display='none'">
                ${d.note ? `<div class="result-note">${d.note}</div>` : ''}
                ${isAdmin ? `<button onclick="deleteEntry('results','${id}')" class="delete-res-btn">حذف</button>` : ''}
            </div>
        </div>`);

    // 3. تجارب المتدربات (التقييمات)
    listenTo("reviews", "reviews-display", (d, id, isAdmin) => `
        <div class="bg-white/70 p-6 rounded-[2rem] border mb-4 text-right shadow-sm relative">
            <div class="flex justify-between items-start mb-2">
                 <h4 class="font-bold text-[#18202B]">${d.studentName}</h4>
                 <span class="text-[10px] bg-[#18202B]/10 text-[#18202B] px-3 py-1 rounded-full font-medium">${d.track}</span>
            </div>
            <p class="text-sm text-gray-600 leading-relaxed">${d.content}</p>
            ${isAdmin ? `<button onclick="deleteEntry('reviews','${id}')" class="text-red-500 text-[10px] block mt-3 underline">حذف التقييم</button>` : ''}
        </div>`);

    // 4. المتميزات 💎
    listenTo("honors", "honors-list", (d, id, isAdmin) => `
        <div class="flex justify-between items-center p-4 bg-white/50 mb-3 rounded-2xl border border-dashed border-[#18202B]/20 font-bold">
            <span>💎 ${d.name}</span>
            ${isAdmin ? `<button onclick="deleteEntry('honors','${id}')" class="text-red-500 text-[10px]">حذف</button>`:''}
        </div>`);

    // 5. النجوم ⭐
    listenTo("stars", "stars-list", (d, id, isAdmin) => `
        <div class="flex items-center justify-between p-4 bg-[#18202B]/10 text-[#18202B] mb-3 rounded-2xl border border-[#18202B]/20 font-bold">
            <p>⭐ ${d.name}</p>
            ${isAdmin ? `<button onclick="deleteEntry('stars','${id}')" class="text-red-500 text-[10px]">حذف</button>`:''}
        </div>`);
}

// تشغيل التطبيق
initApp();
