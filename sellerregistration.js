// --- 1. Supabase Client Setup ---
const SUPABASE_URL = 'https://bzdqxfxjugirfixcpgxg.supabase.co';
const SUPABASE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImJ6ZHF4ZnhqdWdpcmZpeGNwZ3hnIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzI4Nzc0MjMsImV4cCI6MjA4ODQ1MzQyM30.QyS9xsTCPcjjTyraFA3JOAJW2_siMcaIpOvFRVEwD3E';

let _supabase;

// Supabase Init function
function initSupabase() {
    if (typeof supabase !== 'undefined') {
        _supabase = supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
        console.log("✅ Supabase Loaded Successfully!");
    } else {
        console.error("❌ Supabase library missing!");
    }
}

// --- 2. Step Validation (Zaroori Fields Check) ---
// Ye function check karega ki step ke fields bhare hain ya nahi
function validateStep(currentStep) {
    const stepDiv = document.getElementById('step' + currentStep);
    if (!stepDiv) return true;

    // Is step ke andar ke saare inputs ko pakdo
    const inputs = stepDiv.querySelectorAll('input, select, textarea');
    let isValid = true;

    for (let input of inputs) {
        // GST number optional hai, baki sab check karo
        if (input.id === "gst") continue;

        if (input.value.trim() === "") {
            alert(`Bhai, ${input.placeholder || "ye detail"} bharna zaroori hai!`);
            input.focus();
            input.style.border = "2px solid #C65D3B"; // Earth Clay color highlight
            isValid = false;
            break; 
        } else {
            input.style.border = "1px solid #ddd";
        }

        // Mobile validation (Sirf Step 1 ke liye)
        if (input.id === "mobile" && input.value.length !== 10) {
            alert("Bhai, mobile number pure 10 digit ka hona chahiye!");
            isValid = false;
            break;
        }

        // Password validation (Sirf Step 1 ke liye)
        if (input.id === "password" && input.value.length < 6) {
            alert("Password kam se kam 6 characters ka rakho!");
            isValid = false;
            break;
        }
    }
    return isValid;
}

// --- 3. Step Navigation (Global Scope) ---
window.nextStep = function(targetStep) {
    // Agar user aage badhna chahta hai (e.g. 1 se 2 par), toh pichle step ko check karo
    const currentStep = targetStep > 1 ? targetStep - 1 : 1;
    
    // Sirf 'Aage' jaate waqt validate karo, 'Piche' aate waqt nahi
    const movingForward = targetStep > currentStep;

    if (movingForward && !validateStep(currentStep)) {
        return; // Validation fail toh wahin ruko
    }

    console.log("Navigating to step:", targetStep);

    // Saare steps hide karo
    document.querySelectorAll('.form-step').forEach(s => s.classList.remove('active'));
    
    // Target step dikhao
    const targetDiv = document.getElementById('step' + targetStep);
    if (targetDiv) targetDiv.classList.add('active');

    // Progress Bar indicators update karo
    document.querySelectorAll('.step').forEach((ind, index) => {
        if (index < targetStep) ind.classList.add('active');
        else ind.classList.remove('active');
    });
};

// --- 4. Tab Switcher Logic ---
window.switchTab = function(type) {
    if (type === 'login') {
        window.location.href = 'seller_login.html';
    } else {
        location.reload(); // Registration par wapas aane ke liye
    }
};

// --- 5. Session Check on Load ---
document.addEventListener('DOMContentLoaded', () => {
    initSupabase();
    
    const session = localStorage.getItem("uma_seller_session");
    if (session) {
        window.location.href = "seller_dashboard.html";
    }
});

// --- 6. Registration Submission ---
const regForm = document.getElementById('registerForm');
if (regForm) {
    // Browser ka default 'required' popup band karne ke liye
    regForm.setAttribute('novalidate', true);

    regForm.addEventListener('submit', async (e) => {
        e.preventDefault();

        // Final step validation (Bank details etc)
        if (!validateStep(4)) return;
        
        const submitBtn = e.target.querySelector('.submit-btn');
        const originalBtnText = submitBtn.innerHTML;
        
        submitBtn.innerHTML = "<i class='fas fa-spinner fa-spin'></i> Processing...";
        submitBtn.disabled = true;

        const sellerData = {
            owner_name: document.getElementById('ownerName').value,
            mobile: document.getElementById('mobile').value,
            email: document.getElementById('email').value,
            password: document.getElementById('password').value,
            shop_name: document.getElementById('shopName').value,
            business_type: document.getElementById('businessType').value,
            category: document.getElementById('category').value,
            experience: document.getElementById('exp').value,
            address: document.getElementById('address').value,
            district: document.getElementById('district').value,
            pincode: document.getElementById('pincode').value,
            aadhaar_no: document.getElementById('aadhaarNum').value,
            acc_no: document.getElementById('accNum').value,
            ifsc: document.getElementById('ifsc').value,
            status: "pending", // Default pending hi jayega
            created_at: new Date().toISOString()
        };

        try {
            const { data, error } = await _supabase
                .from('sellers')
                .insert([sellerData])
                .select();

            if (error) throw error;

            // Alert message
            alert("🎉 Your registration request has been received by UMA BAZAR! \n\nApproval in 24 hours. Please wait..");
            
            // Wapas Home Page par bhej do
            window.location.href = "index.html"; 

        } catch (err) {
            console.error("Reg Error:", err);
            alert("Error: " + err.message);
            submitBtn.innerHTML = originalBtnText;
            submitBtn.disabled = false;
        }
    }); // Yahan function band hua
} // Yahan if condition band hui