// 1. Supabase Configuration
const supabaseUrl = 'https://bzdqxfxjugirfixcpgxg.supabase.co'; 
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImJ6ZHF4ZnhqdWdpcmZpeGNwZ3hnIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzI4Nzc0MjMsImV4cCI6MjA4ODQ1MzQyM30.QyS9xsTCPcjjTyraFA3JOAJW2_siMcaIpOvFRVEwD3E'; // Dashboard -> API settings se copy karein

const _supabase = supabase.createClient(supabaseUrl, supabaseKey);

// --- 1. LOGIN WITH EMAIL & PASSWORD LOGIC ---
document.getElementById('loginForm').addEventListener('submit', async function(e) {
    e.preventDefault();
    
    // Kyunki humne register.html mein Email liya hai, isliye login bhi email se hoga
    const email = document.getElementById('loginEmail').value; 
    const password = document.getElementById('loginPass').value;
    const mainBtn = document.getElementById('mainBtn');

    mainBtn.innerText = "Checking...";
    mainBtn.disabled = true;

    // Supabase Auth Login Call
    const { data, error } = await _supabase.auth.signInWithPassword({
        email: email,
        password: password,
    });

    if (error) {
        console.error(error);
        alert("Error: Email ya Password galat hai!");
        mainBtn.innerText = "Login Now";
        mainBtn.disabled = false;
    } else {
        // User ka data nikalna jo registration ke waqt metadata mein save kiya tha
        const user = data.user;
        const fullName = user.user_metadata.full_name || "Customer";
        const mobile = user.user_metadata.mobile_number || "0000000000";

        // LocalStorage mein save karo taaki website ko pata rahe user login hai
        localStorage.setItem('isLoggedIn', 'true');
        localStorage.setItem('userName', fullName);
        localStorage.setItem('userMobile', mobile);
        localStorage.setItem('userEmail', email);

        alert("Sahi hai! Welcome back, " + fullName);
        window.location.href = 'index.html';
    }
});

// --- 2. CONTINUE WITH GOOGLE LOGIC ---
const googleBtn = document.querySelector('.google-btn');
if (googleBtn) {
    googleBtn.addEventListener('click', async function() {
        const { data, error } = await _supabase.auth.signInWithOAuth({
            provider: 'google',
            options: {
                redirectTo: window.location.origin + '/index.html' // Login ke baad kahan jana hai
            }
        });

        if (error) {
            alert("Google Login Error: " + error.message);
        }
        // Note: Supabase page ko redirect kar dega Google login par
    });
}

// --- TOGGLE LOGIC (Agar aapko zarurat pade) ---
// Note: Hum sirf Email/Password use kar rahe hain, toh OTP toggle ki zarurat nahi hai.
function toggleLoginMethod() {
    alert("Bhai, abhi hum sirf Email/Password aur Google login use kar rahe hain.");
}
// 1. Social Login Function (Same as Register)
async function signInWithProvider(providerName) {
    const { data, error } = await _supabase.auth.signInWithOAuth({
        provider: providerName,
        options: {
            redirectTo: window.location.origin + '/index.html' 
        }
    });
    if (error) alert("Login Error: " + error.message);
}

// 2. Manual Login (Purane email/pass ke liye)
document.getElementById('loginForm').onsubmit = async (e) => {
    e.preventDefault();
    const email = document.getElementById('loginEmail').value;
    const password = document.getElementById('loginPass').value;

    const { data, error } = await _supabase.auth.signInWithPassword({
        email: email,
        password: password,
    });

    if (error) {
        alert("Bhai, login nahi hua: " + error.message);
    } else {
        alert("Welcome Back!");
        window.location.href = "index.html";
    }
};

// 3. Password Bhool Gaye toh? (Recovery)
async function resetPassword() {
    const email = prompt("Apna registered Email daalein:");
    if (email) {
        const { data, error } = await _supabase.auth.resetPasswordForEmail(email, {
            redirectTo: window.location.origin + '/update-password.html',
        });
        if (error) alert(error.message);
        else alert("Password reset link aapki email par bhej di gayi hai!");
    }
}