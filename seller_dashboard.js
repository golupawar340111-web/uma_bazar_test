// 1. Initialization (Directly define karein taki config.js ki zarurat na pade)
const SB_URL = 'https://bzdqxfxjugirfixcpgxg.supabase.co';
const SB_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImJ6ZHF4ZnhqdWdpcmZpeGNwZ3hnIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzI4Nzc0MjMsImV4cCI6MjA4ODQ1MzQyM30.QyS9xsTCPcjjTyraFA3JOAJW2_siMcaIpOvFRVEwD3E';

// Supabase Client (Global variable 'supabase' use karein)
var supabase = window.supabase.createClient(SB_URL, SB_KEY);

// --- SELLER ID LOGIC ---
let sellerId = localStorage.getItem('seller_id');
const urlParams = new URLSearchParams(window.location.search);
const editId = urlParams.get('edit');

// Agar localStorage khali hai toh URL se uthao
if (!sellerId || sellerId === "null") {
    sellerId = urlParams.get('id');
    if (sellerId) {
        localStorage.setItem('seller_id', sellerId);
    }
}

// Debugging ke liye (Console mein check karein)
console.log("Dashboard initialized for Seller ID:", sellerId);

// Agar localStorage mein nahi hai toh URL se 'id' nikal lo
if (!sellerId) {
    sellerId = urlParams.get('id');
    if (sellerId) {
        localStorage.setItem('seller_id', sellerId);
    }
}

// Console mein check karne ke liye (Taki pata chale ID mil rahi hai ya nahi)
console.log("Current Seller ID:", sellerId);

if (editId) {
    // 1. Heading badal do
    document.getElementById('formTitle').innerText = "Update Product";
    document.getElementById('submitBtn').innerText = "Update Now";
    
    // 2. Purana data fetch karo
    loadExistingProduct(editId);
}

async function loadExistingProduct(id) {
    const { data, error } = await supabase.from('products').select('*').eq('id', id).single();
    if (data) {
        document.getElementById('productName').value = data.title; // Ya 'name'
        document.getElementById('productPrice').value = data.price;
        // ... baaki fields bhi bhar dein
    }
}

// --- A. REAL-TIME AUTH LOGIC (Isse ID apne aap aayegi) ---
// Ye function check karega ki kaunsa user login hai aur uski ID variable mein daal dega
supabase.auth.onAuthStateChange((event, session) => {
    if (session && session.user) {
        sellerId = session.user.id; // Real-time ID set ho gayi
        console.log("Seller logged in with ID:", sellerId);
        
        // ID milne ke baad hi profile load karein
        loadSellerProfile();
    } else {
        console.warn("No active session! Redirecting to login...");
        window.location.href = '../login.html'; 
    }
});

// --- B. PROFILE UPDATE LOGIC (Updated for Real-time ID) ---
window.updateSellerProfile = async function() {
    // Check if ID is available
    if (!sellerId) {
        alert("Galti: Seller ID load nahi hui. Ek baar page refresh karein.");
        return;
    }

    const btn = document.querySelector('.btn-save-profile');
    const originalText = btn.innerHTML;
    
    // UI Loading state
    btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Saving...';
    btn.disabled = true;

    try {
        let bannerUrl = document.getElementById('previewBanner').src;
        let logoUrl = document.getElementById('previewLogo').src;

        const bannerFile = document.getElementById('bannerInput').files[0];
        const logoFile = document.getElementById('logoInput').files[0];

        // 1. Upload images (Using the existing storage function)
        if (bannerFile) bannerUrl = await uploadToStorage(bannerFile, 'banners');
        if (logoFile) logoUrl = await uploadToStorage(logoFile, 'logos');

        // 2. Save Data to Supabase using the Real-time sellerId
        const { error } = await supabase.from('seller_profiles').upsert({
            id: sellerId, // <--- Yahan real ID ja rahi hai
            shop_name: document.getElementById('shopNameInput').value,
            owner_name: document.getElementById('ownerName').value,
            mobile_number: document.getElementById('mobileNumber').value,
            email: document.getElementById('email').value,
            shop_address: document.getElementById('shopAddress').value,
            city: document.getElementById('city').value,
            pincode: document.getElementById('pincode').value,
            shop_description: document.getElementById('shopDesc').value,
            shop_banner_url: bannerUrl,
            shop_logo_url: logoUrl,
            updated_at: new Date()
        });

        if (error) throw error;

        alert("Profile Successfully Update Ho Gaya!");
        window.toggleEditModal(false);
        loadSellerProfile(); 

    } catch (err) {
        alert("Galti: " + err.message);
    } finally {
        btn.innerHTML = originalText;
        btn.disabled = false;
    }
};

// --- C. PURANE LOGICS (SAFE & UNTOUCHED) ---

window.toggleEditModal = function(show) {
    const modal = document.getElementById('editProfileModal');
    if (modal) modal.style.display = show ? 'flex' : 'none';
};

window.toggleWholesaleModal = function(show) {
    const modal = document.getElementById('wholesaleModal');
    if (modal) modal.style.display = show ? 'flex' : 'none';
};

window.previewImage = function(input, previewId) {
    const file = input.files[0];
    if (file) {
        const reader = new FileReader();
        reader.onload = (e) => {
            const previewImg = document.getElementById(previewId);
            if(previewImg) previewImg.src = e.target.result;
        };
        reader.readAsDataURL(file);
    }
};

async function loadSellerProfile() {
    if (!sellerId) return;
    try {
        // 1. Seller Profile details uthana (Purana Logic)
        const { data, error } = await supabase
            .from('seller_profiles')
            .select('*')
            .eq('id', sellerId)
            .single();

        if (error && error.code !== 'PGRST116') throw error;

        // 2. REVIEWS SE RATING CALCULATE KARNA (Naya Logic - Connect to Shop Feed)
        const { data: reviews, error: reviewErr } = await supabase
            .from('reviews')
            .select('rating')
            .eq('seller_id', sellerId);

        let averageRating = "4.5"; // Default agar koi review na ho
        let totalReviews = "0";

        if (!reviewErr && reviews && reviews.length > 0) {
            totalReviews = reviews.length;
            const sum = reviews.reduce((acc, item) => acc + item.rating, 0);
            averageRating = (sum / totalReviews).toFixed(1);
        }

        if (data) {
            // UI Updates (Purane Logics)
            document.getElementById('shopNameDisplay').innerHTML = `${data.shop_name || 'Shop Name'} <i class="fas fa-check-circle verified-icon"></i>`;
            document.querySelector('.tagline').innerText = data.shop_description || "Bharat ka Vishwas, Aapki Apni Dukaan";
            document.getElementById('shopBanner').src = data.shop_banner_url || 'https://via.placeholder.com/800x300';
            document.getElementById('shopLogo').src = data.shop_logo_url || 'https://via.placeholder.com/100';
            
            // Stats Update (Rating aur Customer Count connect ho gaye)
            if(document.getElementById('trustScore')) {
                document.getElementById('trustScore').innerText = averageRating;
            }
            if(document.getElementById('customerCount')) {
                document.getElementById('customerCount').innerText = totalReviews;
            }

            // Modal fields auto-fill (Purane Logics)
            if(document.getElementById('shopNameInput')) document.getElementById('shopNameInput').value = data.shop_name || "";
            if(document.getElementById('ownerName')) document.getElementById('ownerName').value = data.owner_name || "";
            if(document.getElementById('mobileNumber')) document.getElementById('mobileNumber').value = data.mobile_number || "";
            if(document.getElementById('email')) document.getElementById('email').value = data.email || "";
            if(document.getElementById('shopAddress')) document.getElementById('shopAddress').value = data.shop_address || "";
            if(document.getElementById('city')) document.getElementById('city').value = data.city || "";
            if(document.getElementById('pincode')) document.getElementById('pincode').value = data.pincode || "";
            if(document.getElementById('shopDesc')) document.getElementById('shopDesc').value = data.shop_description || "";

            // Sync Preview Images in Modal
            if(document.getElementById('previewBanner')) document.getElementById('previewBanner').src = data.shop_banner_url || 'https://via.placeholder.com/800x300';
            if(document.getElementById('previewLogo')) document.getElementById('previewLogo').src = data.shop_logo_url || 'https://via.placeholder.com/100';
        }
    } catch (err) {
        console.error("Profile load error:", err.message);
    }
}
// Helper for image upload (Ensure this is in your code)
async function uploadToStorage(file, folder) {
    const fileExt = file.name.split('.').pop();
    const fileName = `${sellerId}/${folder}_${Date.now()}.${fileExt}`;
    const { data, error } = await supabase.storage.from('shop-assets').upload(fileName, file);
    if (error) throw error;
    const { data: publicUrl } = supabase.storage.from('shop-assets').getPublicUrl(fileName);
    return publicUrl.publicUrl;
}
// --- PRODUCT LISTING LOGIC (Updated & Fixed with Multi-Image Support) ---
// --- PRODUCT LISTING LOGIC (Full Fix) ---
// --- PRODUCT LISTING LOGIC (Direct Table Links) ---
async function loadSellerProducts() {
    const grid = document.getElementById('productGridDisplay');
    if (!grid) return;

    try {
        grid.innerHTML = "<p style='padding:20px;'>Products load ho rahe hain...</p>";

        if (!sellerId) {
            const { data: { user } } = await supabase.auth.getUser();
            if (user) sellerId = user.id;
            else return;
        }

        // 1. Database se data mangwao
        const { data, error } = await supabase
            .from('products')
            .select('*')
            .eq('seller_id', sellerId);

        if (error) throw error;

        if (data && data.length > 0) {
            grid.innerHTML = data.map(p => {
                // 2. Direct Table Column se link uthao
                // In charo mein se jisme bhi link hoga, wo image dikh jayegi
                const imgLink = p.img_front || p.img_back || p.img_left || p.img_right || 'https://placehold.co/300x200?text=No+Image';
                
                // 3. Title column fix (Aapke console ke mutabiq 'title' hai)
                const pName = p.title || p.name || 'Untitled';
return `
    <div class="product-card" style="border: 1px solid #ddd; padding: 12px; border-radius: 10px; background: #fff; box-shadow: 0 2px 5px rgba(0,0,0,0.1);">
        <div style="width: 100%; height: 160px; border-radius: 6px; overflow: hidden; background: #f9f9f9; display: flex; align-items: center; justify-content: center;">
            <img src="${imgLink}" 
                 alt="${pName}" 
                 onerror="this.src='https://placehold.co/300x200?text=Image+URL+Broken'"
                 style="max-width: 100%; max-height: 100%; object-fit: contain;">
        </div>
        <h3 style="margin: 10px 0 5px; font-size: 16px; color: #333;">${pName}</h3>
        <p style="color: #27ae60; font-weight: bold; font-size: 18px;">₹${p.price || '0'}</p>
        
        <div style="margin-top: 8px; display: flex; justify-content: space-between; align-items: center;">
            <span style="font-size: 11px; padding: 3px 8px; border-radius: 4px; background: ${p.is_approved ? '#e8f5e9' : '#fff3e0'}; color: ${p.is_approved ? '#2e7d32' : '#e65100'};">
                ${p.is_approved ? '✅ Live' : '⏳ Pending Approval'}
            </span>
        </div>

        <div style="margin-top: 12px; display: flex; gap: 8px; border-top: 1px solid #eee; padding-top: 10px;">
            <button onclick="editProduct('${p.id}')" style="flex: 1; background: #3498db; color: white; border: none; padding: 6px; border-radius: 4px; cursor: pointer; font-size: 13px;">
                <i class="fas fa-edit"></i> Edit
            </button>
            <button onclick="deleteProduct('${p.id}')" style="flex: 1; background: #e74c3c; color: white; border: none; padding: 6px; border-radius: 4px; cursor: pointer; font-size: 13px;">
                <i class="fas fa-trash"></i> Delete
            </button>
        </div>
    </div>
`;
            }).join('');
        } else {
            grid.innerHTML = "<p style='padding:20px;'>Table mein koi data nahi mila.</p>";
        }
    } catch (err) {
        console.error("Critical Error:", err.message);
        grid.innerHTML = `<p style="color:red; padding:20px;">Galti: ${err.message}</p>`;
    }
}
document.addEventListener('DOMContentLoaded', () => {
    // Purana logic...
    loadSellerProducts();
    
    // Naya logic
    updateDashboardStats(); 
});

// Page load par call karein
document.addEventListener('DOMContentLoaded', () => {
    setTimeout(loadSellerProducts, 1000);
});
// --- C. STORAGE & UPDATE LOGIC ---

async function uploadToStorage(file, folder) {
    // Unique filename using timestamp
    const fileExt = file.name.split('.').pop();
    const fileName = `${sellerId}/${folder}_${Date.now()}.${fileExt}`;
    
    const { data, error } = await supabase.storage
        .from('shop-assets')
        .upload(fileName, file, { upsert: true });

    if (error) throw error;

    const { data: publicUrl } = supabase.storage.from('shop-assets').getPublicUrl(fileName);
    return publicUrl.publicUrl;
}

window.updateSellerProfile = async function() {
    // 1. Safety Check: Agar user login nahi hai ya ID nahi mili toh aage mat badho
    if (!sellerId) {
        alert("Galti: Seller ID nahi mili! Ek baar page refresh karein.");
        console.error("Update failed because sellerId is null/undefined");
        return;
    }

    const btn = document.querySelector('.btn-save-profile');
    const originalText = btn.innerHTML;
    
    // UI Loading state
    btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Saving...';
    btn.disabled = true;

    try {
        let bannerUrl = document.getElementById('previewBanner').src;
        let logoUrl = document.getElementById('previewLogo').src;

        const bannerFile = document.getElementById('bannerInput').files[0];
        const logoFile = document.getElementById('logoInput').files[0];

        // 2. Upload images if selected
        if (bannerFile) bannerUrl = await uploadToStorage(bannerFile, 'banners');
        if (logoFile) logoUrl = await uploadToStorage(logoFile, 'logos');

        // 3. Save Data to Supabase (Ensure id is passed)
        const { error } = await supabase.from('seller_profiles').upsert({
            id: sellerId, // <--- Ye ab null nahi jayega
            shop_name: document.getElementById('shopNameInput').value,
            owner_name: document.getElementById('ownerName').value,
            mobile_number: document.getElementById('mobileNumber').value,
            email: document.getElementById('email').value,
            shop_address: document.getElementById('shopAddress').value,
            city: document.getElementById('city').value,
            pincode: document.getElementById('pincode').value,
            shop_description: document.getElementById('shopDesc').value,
            shop_banner_url: bannerUrl,
            shop_logo_url: logoUrl,
            updated_at: new Date()
        });

        if (error) throw error;

        alert("Profile Updated Successfully!");
        window.toggleEditModal(false);
        loadSellerProfile(); // Refresh UI

    } catch (err) {
        // Agar error aaye toh alert mein dikhao
        alert("Galti hui: " + err.message);
        console.error("Full Error Details:", err);
    } finally {
        btn.innerHTML = originalText;
        btn.disabled = false;
    }
};
// --- D. EXTRA ACTIONS ---

window.contactSupport = function() {
    const mobile = document.getElementById('mobileNumber').value || "91";
    window.open(`https://wa.me/${mobile}?text=Inquiry from Uma Bazar Dashboard`, '_blank');
};

window.logout = async function() {
    await supabase.auth.signOut();
    window.location.href = '../login.html';
};

// --- E. INITIALIZATION ---

document.addEventListener('DOMContentLoaded', async () => {
    // Check if Supabase is loaded, if not wait 500ms
    if (!initSupabase()) {
        console.log("Supabase loading... retrying in 500ms");
        setTimeout(() => { location.reload(); }, 500); 
        return;
    }

    try {
        const { data: { user }, error } = await supabase.auth.getUser();
        
        if (user) {
            sellerId = user.id;
            console.log("Seller Authenticated:", sellerId);
            loadSellerProfile();
            loadSellerProducts();
        } else {
            console.warn("No user found, redirecting to login...");
            window.location.href = '../login.html';
        }
    } catch (e) {
        console.error("Critical Auth Error:", e);
    }
});
// --- B. PROFILE SAVE/UPDATE LOGIC ---
window.saveProfile = async function() {
    // 1. Safety Check: Agar ID nahi mili toh aage mat badho
    if (!sellerId) {
        // Dobara koshish karo ID nikalne ki agar pehle fail hui ho
        const { data: { user } } = await supabase.auth.getUser();
        if (user) {
            sellerId = user.id;
        } else {
            alert("Galti: Seller ID nahi mili! Ek baar logout karke login karein.");
            return;
        }
    }

    const btn = document.querySelector('.btn-save-profile');
    const originalText = btn ? btn.innerHTML : "Save";
    
    // UI Loading state
    if(btn) {
        btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Saving...';
        btn.disabled = true;
    }

    try {
        let bannerUrl = document.getElementById('previewBanner').src;
        let logoUrl = document.getElementById('previewLogo').src;

        const bannerFile = document.getElementById('bannerInput').files[0];
        const logoFile = document.getElementById('logoInput').files[0];

        // 2. Upload images if selected
        if (bannerFile) bannerUrl = await uploadToStorage(bannerFile, 'banners');
        if (logoFile) logoUrl = await uploadToStorage(logoFile, 'logos');

        // 3. Save Data to Supabase (UPSERT: Update if exists, else Insert)
        const { error } = await supabase.from('seller_profiles').upsert({
            id: sellerId, 
            shop_name: document.getElementById('shopNameInput').value,
            owner_name: document.getElementById('ownerName').value,
            mobile_number: document.getElementById('mobileNumber').value,
            email: document.getElementById('email').value,
            shop_address: document.getElementById('shopAddress').value,
            city: document.getElementById('city').value,
            pincode: document.getElementById('pincode').value,
            shop_description: document.getElementById('shopDesc').value,
            shop_banner_url: bannerUrl,
            shop_logo_url: logoUrl,
            updated_at: new Date()
        });

        if (error) throw error;

        alert("✅ Profile Successfully Saved!");
        
        // Modal band karo aur UI refresh karo
        if (typeof window.toggleEditModal === "function") window.toggleEditModal(false);
        loadSellerProfile(); 

    } catch (err) {
        alert("Dhat teri ki! Error aaya: " + err.message);
        console.error("Full Error Details:", err);
    } finally {
        if(btn) {
            btn.innerHTML = originalText;
            btn.disabled = false;
        }
    }
};
// --- DELETE LOGIC ---
async function deleteProduct(id) {
    if (confirm("Kya aap sach mein ye product delete karna chahte hain?")) {
        const { error } = await supabase
            .from('products')
            .select('*')
            .delete()
            .eq('id', id);

        if (error) {
            alert("Delete nahi ho paya: " + error.message);
        } else {
            alert("Product delete ho gaya!");
            loadSellerProducts(); // Dashboard refresh karein
        }
    }
}

// --- EDIT LOGIC ---
function editProduct(id) {
    // Product ID ko URL mein bhej rahe hain taaki add-product.html pe pehchan sakein
    window.location.href = `add-product.html?edit=${id}`;
}
async function handleFormSubmit(e) {
    e.preventDefault();
    
    const productData = {
        title: document.getElementById('productName').value,
        price: document.getElementById('productPrice').value,
        // ... baaki data
    };

    if (editId) {
        // --- UPDATE LOGIC ---
        const { error } = await supabase
            .from('products')
            .update(productData)
            .eq('id', editId);
            
        if (!error) alert("Product Update Ho Gaya!");
    } else {
        // --- INSERT LOGIC (Purana wala) ---
        const { error } = await supabase.from('products').insert([productData]);
        if (!error) alert("Naya Product Add Ho Gaya!");
    }
}
async function updateDashboardStats() {
    // LocalStorage se ID nikalna
    const currentSellerId = localStorage.getItem('seller_id'); 
    
    if (!currentSellerId) {
        console.error("Seller ID null hai, login check karein!");
        return;
    }

    try {
        // favorites table se count fetch karein
        const { count, error } = await _supabase
            .from('favorites')
            .select('*', { count: 'exact', head: true })
            .eq('shop_id', currentSellerId); // DHAYAN DE: Yahan shop_id hona chahiye

        if (error) throw error;

        // UI update karein
        if(document.getElementById('customerCount')) {
            document.getElementById('customerCount').innerText = count || 0;
            console.log("Favorite Count updated:", count);
        }

    } catch (err) {
        console.error("Fetch Error:", err.message);
    }
}