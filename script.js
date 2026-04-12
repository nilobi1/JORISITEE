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

// --- نظام تسجيل الدخول ---
window.handleAuth = async () => {
    if (auth.currentUser) {
        if (confirm("هل تريدين تسجيل الخروج؟")) {
            await signOut(auth).then(() => { window.location.reload(); });
        }
    } else {
        try { await signInWithPopup(auth, provider); } 
        catch (e) { alert("خطأ في تسجيل الدخول: " + e.message); }
    }
};

onAuthStateChanged(auth, (user) => {
    const authBtn = document.getElementById('auth-header-btn');
    const adminIcon = document.getElementById('admin-icon-btn');
    if (authBtn) {
        authBtn.innerText = user ? "تسجيل الخروج" : "تسجيل الدخول";
        authBtn.onclick = window.handleAuth;
    }
    if (user && user.email === ADMIN_EMAIL) {
        adminIcon?.classList.remove('hidden');
        adminIcon.onclick = window.toggleDashboard;
    } else {
        adminIcon?.classList.add('hidden');
    }
});

window.toggleDashboard = () => document.getElementById('admin-dashboard')?.classList.toggle('hidden');
document.getElementById('close-admin-btn')?.addEventListener('click', window.toggleDashboard);

window.deleteEntry = async (col, id) => {
    if (confirm("هل أنتِ متأكدة من الحذف؟")) {
        try { await deleteDoc(doc(db, col, id)); } 
        catch (e) { alert("حدث خطأ أثناء الحذف"); }
    }
};

// --- إرسال البيانات من لوحة التحكم ---
const setupAdminBtn = (btnId, colName, dataFn, successMsg) => {
    document.getElementById(btnId)?.addEventListener('click', async () => {
        const data = dataFn();
        if (!data) return;
        try {
            await addDoc(collection(db, colName), { ...data, createdAt: serverTimestamp() });
            alert(successMsg);
            // تفريغ الحقول بعد النجاح
            if(btnId === 'add-honor-btn') {
                document.getElementById('honored-name').value = "";
                document.getElementById('honored-track').value = "";
            }
            if(btnId === 'add-star-btn') {
                document.getElementById('star-name').value = "";
            }
        } catch (e) { alert("فشل في الإضافة: تأكدي من تسجيل الدخول كأدمن"); }
    });
};

// 1. إضافة متميزة (تم التعديل ليشمل المسار)
setupAdminBtn('add-honor-btn', 'honors', () => {
    const name = document.getElementById('honored-name').value.trim();
    const track = document.getElementById('honored-track').value.trim();
    return (name && track) ? { name, track } : alert("اكتبي اسم المتدربة والمسار");
}, "تمت إضافة المتميزة للقائمة 💎");

// 2. تتويج نجمة الأسبوع
setupAdminBtn('add-star-btn', 'stars', () => {
    const name = document.getElementById('star-name').value.trim();
    return name ? { name } : alert("اكتبي اسم النجمة");
}, "تم إعلان النجمة بنجاح 👑");

// 3. نشر ثمار المتدربات (الصور)
setupAdminBtn('add-result-btn', 'results', () => {
    let url = document.getElementById('admin-result-url').value.trim();
    const note = document.getElementById('admin-result-note')?.value || "";
    if (url.includes('[img]')) url = url.split('[img]')[1].split('[/img]')[0];
    return url ? { imageUrl: url, note } : alert("أدخلي رابط الصورة المباشر");
}, "تم نشر النتيجة ✅");

// --- عرض البيانات المباشر ---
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
    // عرض المتميزات (مع المسار)
    listenTo("honors", "honors-list", (d, id, isAdmin) => `
        <div class="flex justify-between items-center p-4 bg-gray-50 mb-3 rounded-2xl border border-dashed border-[#18202B]/20">
            <div class="text-right">
                <p class="font-bold text-[#18202B]">💎 ${d.name}</p>
                <p class="text-xs text-blue-600 font-medium">${d.track}</p>
            </div>
            ${isAdmin ? `<button onclick="deleteEntry('honors','${id}')" class="text-red-500 text-xs underline">حذف</button>`:''}
        </div>`);

    // عرض نجمة الأسبوع
    listenTo("stars", "stars-list", (d, id, isAdmin) => `
        <div class="flex items-center justify-between p-4 bg-white/10 text-white mb-3 rounded-2xl border border-white/10 backdrop-blur-sm">
            <span class="font-bold">⭐ ${d.name}</span>
            ${isAdmin ? `<button onclick="deleteEntry('stars','${id}')" class="text-red-300 text-xs underline">حذف</button>`:''}
        </div>`);

    // عرض النتائج
    listenTo("results", "results-display", (d, id, isAdmin) => `
        <div class="result-item-wrapper">
            <div class="result-card-inner">
                <img src="${d.imageUrl}" loading="lazy">
                ${d.note ? `<div class="result-note">${d.note}</div>` : ''}
                ${isAdmin ? `<button onclick="deleteEntry('results','${id}')" class="delete-res-btn">حذف</button>` : ''}
            </div>
        </div>`);
}

initApp();
