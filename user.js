// ==========================================
// 1. INITIALIZE SUPABASE
// ==========================================
const SUPABASE_URL = 'https://bzdqxfxjugirfixcpgxg.supabase.co';
const SUPABASE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImJ6ZHF4ZnhqdWdpcmZpeGNwZ3hnIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzI4Nzc0MjMsImV4cCI6MjA4ODQ1MzQyM30.QyS9xsTCPcjjTyraFA3JOAJW2_siMcaIpOvFRVEwD3E';

const _supabase = supabase.createClient(SUPABASE_URL, SUPABASE_KEY);

// ==========================================
// 2. MAIN FUNCTION: SYNC PROFILE DATA
// ==========================================
async function syncProfilePage() {
    try {
        // A. Check Session (User Login hai ya nahi)
        const { data: { session }, error: authError } = await _supabase.auth.getSession();

        if (authError) throw authError;

        if (session && session.user) {
            const user = session.user;
            console.log("Logged in User ID:", user.id);

            // B. Fetch from 'profiles' table
            const { data: dbProfile, error: dbError } = await _supabase
                .from('profiles')
                .select('full_name, mobile')
                .eq('id', user.id)
                .maybeSingle();

            if (dbError) console.warn("Database Fetch Warning:", dbError.message);

            // C. Logic: Kis naam ko dikhana hai?
            // Order: 1. Table Name > 2. Google/Metadata Name > 3. Email Prefix
            let displayName = "Customer";
            if (dbProfile && dbProfile.full_name) {
                displayName = dbProfile.full_name;
            } else if (user.user_metadata && user.user_metadata.full_name) {
                displayName = user.user_metadata.full_name;
            } else {
                displayName = user.email.split('@')[0];
            }

            // D. Logic: Phone number update
            let displayPhone = "+91 0000000000";
            if (dbProfile && dbProfile.mobile) {
                displayPhone = "+91 " + dbProfile.mobile;
            } else if (user.phone) {
                displayPhone = user.phone;
            }

            // E. Update HTML Elements
            const nameElem = document.getElementById('userNameDisplay');
            const phoneElem = document.getElementById('userPhoneDisplay');
            const imgElem = document.getElementById('user-img');
            const iconElem = document.getElementById('user-icon');

            if (nameElem) nameElem.innerText = "Welcome, " + displayName;
            if (phoneElem) phoneElem.innerText = displayPhone;

            // F. Avatar logic (Initial letters wala photo)
            if (imgElem) {
                imgElem.src = `https://ui-avatars.com/api/?name=${encodeURIComponent(displayName)}&background=FF9933&color=fff&bold=true`;
                imgElem.style.display = 'block';
                if (iconElem) iconElem.style.display = 'none';
            }

            // G. Order Count Load karein
            fetchUserOrderCount(user.id);

        } else {
            console.log("No session found, redirecting...");
            window.location.href = 'login.html';
        }
    } catch (err) {
        console.error("Profile sync error:", err.message);
    }
}

// ==========================================
// 3. FETCH ORDER COUNT
// ==========================================
async function fetchUserOrderCount(uid) {
    const orderCountBadge = document.getElementById('orderCount');
    if (!orderCountBadge) return;

    try {
        const { count, error } = await _supabase
            .from('orders')
            .select('*', { count: 'exact', head: true })
            .eq('user_id', uid);

        if (!error) {
            orderCountBadge.innerText = count || "0";
        }
    } catch (e) {
        console.log("Order count fetch failed.");
    }
}

// ==========================================
// 4. LOGOUT FUNCTION
// ==========================================
async function userLogout() {
    const confirmLogout = confirm("Bhai, kya aap sach mein Logout karna chahte hain?");
    if (confirmLogout) {
        const { error } = await _supabase.auth.signOut();
        if (!error) {
            window.location.href = 'index.html';
        } else {
            alert("Logout fail: " + error.message);
        }
    }
}

// ==========================================
// 5. EVENT LISTENERS
// ==========================================
document.addEventListener('DOMContentLoaded', syncProfilePage);

// Auth state change listener (Real-time updates)
_supabase.auth.onAuthStateChange((event, session) => {
    if (event === 'SIGNED_IN') syncProfilePage();
    if (event === 'SIGNED_OUT') window.location.href = 'index.html';
});