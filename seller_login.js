// --- 1. Supabase Config ---
const SUPABASE_URL = 'https://bzdqxfxjugirfixcpgxg.supabase.co';
const SUPABASE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImJ6ZHF4ZnhqdWdpcmZpeGNwZ3hnIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzI4Nzc0MjMsImV4cCI6MjA4ODQ1MzQyM30.QyS9xsTCPcjjTyraFA3JOAJW2_siMcaIpOvFRVEwD3E';

let _supabase;

// Check if Supabase library is loaded
function checkSupabase() {
    if (typeof supabase !== 'undefined') {
        _supabase = supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
        console.log("✅ Supabase init successful");
        return true;
    } else {
        console.error("❌ Supabase library missing!");
        alert("Fatal Error: Supabase library failed to load.");
        return false;
    }
}

// Initial check
document.addEventListener('DOMContentLoaded', () => {
    checkSupabase();
});

// --- 2. Login Logic (Mobile or Email) ---
const loginForm = document.getElementById('loginForm');
if (loginForm) {
    loginForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        
        if (!_supabase && !checkSupabase()) return;

        const btn = document.getElementById('loginBtn');
        // Maan lo tumhare HTML mein input id 'loginIdentifier' hai (Mobile ya Email ke liye)
        const identifier = document.getElementById('loginMobile').value.trim(); 
        const pass = document.getElementById('loginPassword').value;

        btn.disabled = true;
        btn.innerHTML = "<i class='fas fa-spinner fa-spin'></i> Processing...";

        try {
            // OR filter ka use karke Mobile aur Email dono check karenge
            const { data: seller, error } = await _supabase
                .from('sellers')
                .select('*')
                .or(`mobile.eq.${identifier},email.eq.${identifier}`)
                .eq('password', pass)
                .maybeSingle();

            if (error) throw error;

            if (seller) {
                // --- STATUS CHECK (MOST IMPORTANT) ---
                if (seller.status === 'pending') {
                    alert("⚠️ Aapka account abhi PENDING hai. \n\nAdmin ke approve karne ka intezar karein (24 Hours).");
                    btn.disabled = false;
                    btn.innerText = "Login Now";
                    return; // Dashboard par nahi jane dega
                }

                if (seller.status === 'rejected') {
                    alert("❌ Aapka registration reject kar diya gaya hai. Kripya support se baat karein.");
                    btn.disabled = false;
                    btn.innerText = "Login Now";
                    return;
                }

                // Agar status 'approved' hai
                alert("Welcome back, " + seller.owner_name + "! 🚀");
                localStorage.setItem("uma_seller_session", JSON.stringify(seller));
                window.location.href = "seller_dashboard.html";

            } else {
                alert("Galat Details! Kripya sahi Mobile/Email aur Password dalein.");
                btn.disabled = false;
                btn.innerText = "Login Now";
            }

        } catch (err) {
            console.error("Login Error:", err);
            alert("Login Fail: " + err.message);
            btn.disabled = false;
            btn.innerText = "Login Now";
        }
    });
}