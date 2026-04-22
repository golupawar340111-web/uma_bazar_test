// Supabase Configuration
const supabaseUrl = 'https://bzdqxfxjugirfixcpgxg.supabase.co'; 
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImJ6ZHF4ZnhqdWdpcmZpeGNwZ3hnIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzI4Nzc0MjMsImV4cCI6MjA4ODQ1MzQyM30.QyS9xsTCPcjjTyraFA3JOAJW2_siMcaIpOvFRVEwD3E'; 
const _supabase = supabase.createClient(supabaseUrl, supabaseKey);

document.getElementById('registerForm').addEventListener('submit', async function(e) {
    e.preventDefault();
    
    const name = document.getElementById('regName').value;
    const email = document.getElementById('regEmail').value;
    const mobile = document.getElementById('regMobile').value;
    const password = document.getElementById('regPass').value;

    const btn = document.getElementById('regBtn');
    btn.innerText = "Registering...";
    btn.disabled = true;

    // Supabase Email SignUp
    const { data, error } = await _supabase.auth.signUp({
        email: email,
        password: password,
        options: {
            data: {
                full_name: name,
                mobile_number: mobile
            }
        }
    });

    if (error) {
        alert("Registration Error: " + error.message);
        btn.innerText = "Create Account";
        btn.disabled = false;
    } else {
        // Data LocalStorage mein save kar lo
        localStorage.setItem('userName', name);
        localStorage.setItem('userMobile', mobile);
        localStorage.setItem('isLoggedIn', 'true');

        alert("Abhinandan! Aapka account ban gaya hai. Kripya apni Email check karein aur verify karein.");
        
        // Seedha index page par bhej do
        window.location.href = 'index.html';
    }
});

// Supabase Social Auth Function
async function signInWithProvider(providerName) {
    try {
        const { data, error } = await _supabase.auth.signInWithOAuth({
            provider: providerName,
            options: {
                redirectTo: window.location.origin + '/index.html' // Login ke baad kahan bhejna hai
            }
        });

        if (error) throw error;
    } catch (error) {
        alert("Social Login Fail: " + error.message);
        console.error("Auth Error:", error);
    }
}