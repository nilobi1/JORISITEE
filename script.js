import { initializeApp } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-app.js";
import { getFirestore, collection, addDoc, query, orderBy, onSnapshot, doc, deleteDoc, serverTimestamp } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore.js";
import { getAuth, onAuthStateChanged, signOut, GoogleAuthProvider, signInWithPopup } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-auth.js";

// --- ⚙️ إعدادات Firebase الخاصة بكِ ---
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

const ADMIN_EMAIL = "nllio1721@gmail.com";

// --- 📧 إعدادات EmailJS ---
(function() {
    emailjs.init("vJxG2maud08CBopXQ"); 
})();

// --- 🔐 نظام الدخول والخروج ---
window.handleAuth = async () => {
    if (auth.currentUser) {
        if (confirm("هل تريدين تسجيل الخروج؟")) await signOut(auth).then(() => location.reload());
    } else {
        try { await signInWithPopup(auth, provider); } 
        catch (e) { alert("خطأ في الدخول: " + e.message); }
    }
};

window.toggleDashboard = () => document.getElementById('admin-dashboard')?.classList.toggle('hidden');
document.getElementById('close-admin-btn')?.addEventListener('click', window.toggleDashboard);

window.deleteEntry = async (col, id) => {
    if (confirm("هل أنتِ متأكدة من الحذف؟")) {
        try { await deleteDoc(doc(db, col, id)); } catch (e) { alert("تم الحذف ✅"); }
    }
};

// --- 📥 ربط أزرار الإضافة (لوحة التحكم) ---

// 1. إضافة إعلان
document.getElementById('add-ann-btn')?.addEventListener('click', async () => {
    const title = document.getElementById('admin-ann-title').value;
    const desc = document.getElementById('admin-ann-desc').value;
    if(!title) return alert("اكتبي العنوان");
    await addDoc(collection(db, "announcements"), { title, desc, createdAt: serverTimestamp() });
    alert("تم النشر ✅");
    document.getElementById('admin-ann-title').value = "";
    document.getElementById('admin-ann-desc').value = "";
});

// 2. إضافة متدربة متميزة
document.getElementById('add-honor-btn')?.addEventListener('click', async () => {
    const name = document.getElementById('honored-name').value;
    const track = document.getElementById('honored-track').value;
    if(!name) return alert("اكتبي الاسم");
    await addDoc(collection(db, "honors"), { name, track, createdAt: serverTimestamp() });
    alert("تمت الإضافة ✅");
    document.getElementById('honored-name').value = "";
    document.getElementById('honored-track').value = "";
});

// 3. إضافة نجمة الأسبوع
document.getElementById('add-star-btn')?.addEventListener('click', async () => {
    const name = document.getElementById('star-name').value;
    if(!name) return alert("اكتبي الاسم");
    await addDoc(collection(db, "stars"), { name, createdAt: serverTimestamp() });
    alert("تم التتويج 👑");
    document.getElementById('star-name').value = "";
});

// 4. إضافة فيديو
document.getElementById('add-video-btn')?.addEventListener('click', async () => {
    const title = document.getElementById('admin-video-title').value;
    const url = document.getElementById('admin-video-url').value;
    if(!title || !url) return alert("أكملي بيانات الفيديو");
    await addDoc(collection(db, "videos"), { title, url, createdAt: serverTimestamp() });
    alert("تم نشر الفيديو ✅");
});

// 5. إضافة كويز
document.getElementById('add-quiz-btn')?.addEventListener('click', async () => {
    const question = document.getElementById('quiz-question').value;
    const options = [
        document.getElementById('opt-1').value,
        document.getElementById('opt-2').value,
        document.getElementById('opt-3').value,
        document.getElementById('opt-4').value
    ];
    const correct = document.getElementById('correct-opt').value;
    if(!question) return alert("اكتبي السؤال");
    await addDoc(collection(db, "quizzes"), { question, options, correctAnswer: parseInt(correct), createdAt: serverTimestamp() });
    alert("تم نشر الكويز ✅");
});

// 6. إضافة نتيجة (المعدل لدعم التعليق)
document.getElementById('add-result-btn')?.addEventListener('click', async () => {
    const url = document.getElementById('admin-result-url').value;
    const note = document.getElementById('admin-result-note')?.value || ""; // سحب التعليق
    if(!url) return alert("أدخلي رابط الصورة");
    await addDoc(collection(db, "results"), { 
        imageUrl: url, 
        note: note, // حفظ التعليق في قاعدة البيانات
        createdAt: serverTimestamp() 
    });
    alert("تم نشر النتيجة ✅");
    document.getElementById('admin-result-url').value = "";
    if(document.getElementById('admin-result-note')) document.getElementById('admin-result-note').value = "";
});

// --- 📧 نظام حجز الاستشارة ---
document.getElementById('booking-form')?.addEventListener('submit', async function(event) {
    event.preventDefault();
    const submitBtn = this.querySelector('button[type="submit"]');
    const params = {
        book_name: document.getElementById('book_name').value,
        book_email: document.getElementById('book_email').value,
        book_phone: document.getElementById('country_code').value + document.getElementById('book_phone').value,
        book_time: document.getElementById('book_time').value,
        book_msg: document.getElementById('book_msg').value
    };
    try {
        submitBtn.innerText = "جاري الإرسال...";
        submitBtn.disabled = true;
        await emailjs.send("service_uql1fd8", "template_v7s23dn", params);
        alert("تم تأكيد حجزك بنجاح! ✨");
        this.reset();
    } catch (e) { alert("خطأ في الإرسال"); }
    finally { submitBtn.innerText = "تأكيد الحجز"; submitBtn.disabled = false; }
});

// --- ✍️ إضافة تجربة طالبة ---
window.publishReview = async () => {
    const name = document.getElementById('reviewer-name')?.value;
    const track = document.getElementById('reviewer-track')?.value;
    const content = document.getElementById('reviewer-text')?.value;
    if (!name || !content) return alert("أكملي البيانات");
    await addDoc(collection(db, "reviews"), { studentName: name, track, content, createdAt: serverTimestamp() });
    alert("تم النشر! شكراً لكِ ✨");
    document.getElementById('reviewer-name').value = "";
    document.getElementById('reviewer-text').value = "";
};

// --- ✅ تصحيح الكويز ---
window.checkAnswer = (btn, sel, cor) => {
    const btns = btn.parentElement.querySelectorAll('button');
    btns.forEach(b => b.disabled = true);
    if (sel === cor) btn.classList.add('bg-green-500', 'text-white');
    else { btn.classList.add('bg-red-500', 'text-white'); btns[cor].classList.add('bg-green-200'); }
};

// --- 🟢 مراقبة الحالة ---
onAuthStateChanged(auth, (user) => {
    const authBtn = document.getElementById('auth-header-btn');
    const adminIcon = document.getElementById('admin-icon-btn');
    if (authBtn) {
        authBtn.innerText = user ? "تسجيل الخروج" : "تسجيل الدخول";
        authBtn.onclick = window.handleAuth;
    }
    if (user && user.email === ADMIN_EMAIL) {
        if (adminIcon) { adminIcon.classList.remove('hidden'); adminIcon.onclick = window.toggleDashboard; }
    } else {
        if (adminIcon) adminIcon.classList.add('hidden');
    }
    initApp();
});

// --- 👂 جلب وعرض البيانات ---
function initApp() {
    listenTo("announcements", "announcements-list", (d, id, isAdmin) => `
        <div class="bg-white p-4 rounded-3xl border mb-2 text-right relative">
            <h4 class="font-bold">${d.title}</h4>
            <p class="text-sm text-gray-500">${d.desc || ''}</p>
            ${isAdmin ? `<button onclick="deleteEntry('announcements','${id}')" class="text-red-500 text-[10px]">حذف</button>`:''}
        </div>`);

    listenTo("quizzes", "quizzes-display", (d, id, isAdmin) => `
        <div class="bg-purple-50 p-6 rounded-[2.5rem] mb-6 text-right border relative">
            <h4 class="font-bold mb-4">${d.question}</h4>
            <div class="grid gap-2">
                ${d.options.map((o, i) => `<button onclick="checkAnswer(this,${i},${d.correctAnswer})" class="p-3 bg-white rounded-xl text-sm border hover:bg-purple-100 transition text-right shadow-sm">${o}</button>`).join('')}
            </div>
            ${isAdmin ? `<button onclick="deleteEntry('quizzes','${id}')" class="text-red-500 text-[10px] mt-2 block">حذف</button>` : ''}
        </div>`);

    listenTo("videos", "episodes-display", (d, id, isAdmin) => {
        let vId = d.url.includes("youtu.be/") ? d.url.split("youtu.be/")[1] : new URLSearchParams(new URL(d.url).search).get("v");
        return `<div class="mb-6 bg-white p-3 rounded-[2rem] border shadow-sm">
            <h4 class="mb-2 font-bold px-2 text-right">${d.title}</h4>
            <iframe src="https://www.youtube.com/embed/${vId}" class="w-full aspect-video rounded-2xl" frameborder="0"></iframe>
            ${isAdmin ? `<button onclick="deleteEntry('videos','${id}')" class="text-red-500 text-[10px] mt-2 block">حذف</button>`:''}
        </div>`;
    });

    // --- تعديل عرض النتائج لتشمل التعليق ---
    listenTo("results", "results-display", (d, id, isAdmin) => `
        <div class="relative mb-6 break-inside-avoid bg-white rounded-3xl overflow-hidden border shadow-sm">
            <img src="${d.imageUrl}" class="w-full h-auto">
            ${d.note ? `<div class="p-4 bg-white/90 border-t text-right">
                <p class="text-sm text-gray-600 font-medium">${d.note}</p>
            </div>` : ''}
            ${isAdmin ? `<button onclick="deleteEntry('results','${id}')" class="absolute top-2 left-2 bg-red-600 text-white px-3 py-1 rounded-full text-xs font-bold">حذف</button>` : ''}
        </div>`);

    listenTo("reviews", "reviews-display", (d, id, isAdmin) => `
        <div class="bg-white/70 p-6 rounded-[2rem] border mb-4 text-right shadow-sm relative">
            <h4 class="font-bold">${d.studentName} <span class="text-[10px] bg-gray-100 px-2 py-1 rounded-full">${d.track}</span></h4>
            <p class="text-sm text-gray-600 mt-2">${d.content}</p>
            ${isAdmin ? `<button onclick="deleteEntry('reviews','${id}')" class="text-red-500 text-[10px] block mt-2">حذف</button>` : ''}
        </div>`);

    listenTo("honors", "honors-list", (d, id, isAdmin) => `
        <div class="flex justify-between items-center p-3 bg-blue-50 mb-2 rounded-2xl border font-bold">
            <span>💎 ${d.name}</span>
            ${isAdmin ? `<button onclick="deleteEntry('honors','${id}')" class="text-red-500 text-[10px]">حذف</button>`:''}
        </div>`);

    listenTo("stars", "stars-list", (d, id, isAdmin) => `
        <div class="flex items-center justify-between p-4 bg-white/10 text-white mb-2 rounded-2xl border border-white/10 font-bold">
            <p>⭐ ${d.name}</p>
            ${isAdmin ? `<button onclick="deleteEntry('stars','${id}')" class="text-red-400 text-[10px]">حذف</button>`:''}
        </div>`);
}

function listenTo(col, containerId, template) {
    const c = document.getElementById(containerId);
    if (!c) return;
    onSnapshot(query(collection(db, col), orderBy("createdAt", "desc")), (snap) => {
        c.innerHTML = "";
        const isAdmin = auth.currentUser?.email === ADMIN_EMAIL;
        snap.forEach(docSnap => c.innerHTML += template(docSnap.data(), docSnap.id, isAdmin));
    });
}