// --- 1. Supabase Initialization ---
const supabaseUrl = 'https://bzdqxfxjugirfixcpgxg.supabase.co';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImJ6ZHF4ZnhqdWdpcmZpeGNwZ3hnIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzI4Nzc0MjMsImV4cCI6MjA4ODQ1MzQyM30.QyS9xsTCPcjjTyraFA3JOAJW2_siMcaIpOvFRVEwD3E';
const _supabase = supabase.createClient(supabaseUrl, supabaseKey);
let allProductsData = []; 

// --- 2. Auth Status Check (Real-time with Profile) ---
async function checkAuthStatus() {
    const authSection = document.getElementById('authSection');
    if (!authSection) return;

    const { data: { user } } = await _supabase.auth.getUser();

    if (user) {
        // CASE: User Login Hai
        let displayName = user.user_metadata.full_name || 
                          user.user_metadata.display_name || 
                          user.email.split('@')[0];

        const userAvatar = user.user_metadata.avatar_url || 
                           `https://ui-avatars.com/api/?name=${displayName}&background=4361ee&color=fff`;

        authSection.innerHTML = `
            <div class="icon-item" onclick="window.location.href='user.html'" style="cursor:pointer; display:flex; align-items:center; gap:8px;">
                <img src="${userAvatar}" style="width:30px; height:30px; border-radius:50%; border:2px solid #4361ee; object-fit:cover;">
                <span style="font-weight:600; color:#333;">Hi, ${displayName.split(' ')[0]}</span>
            </div>
            <div class="icon-item" onclick="logoutUser()" style="cursor:pointer">
                <i class="fas fa-sign-out-alt"></i>
                <span>Logout</span>
            </div>
            <div class="icon-item cart-btn" onclick="toggleCart()">
                <i class="fas fa-shopping-cart"></i>
                <span id="cart-count">0</span>
            </div>`;
        
        loadSmartRecommendations(user.id);
        updateCartBadge(user.id);
    } else {
        // CASE: User Logout Hai
        authSection.innerHTML = `
            <div class="icon-item" onclick="window.location.href='login.html'"><i class="fas fa-user"></i><span>Login</span></div>
            <div class="icon-item" onclick="window.location.href='register.html'"><i class="fas fa-user-plus"></i><span>Register</span></div>
            <div class="icon-item cart-btn" onclick="toggleCart()"><i class="fas fa-shopping-cart"></i><span id="cart-count">0</span></div>`;
    }
}

async function logoutUser() {
    try {
        const { error } = await _supabase.auth.signOut();
        if (error) throw error;

        // Local storage saaf karo
        localStorage.clear();
        
        // UI ko refresh karo bina page reload kiye (Fast experience)
        await checkAuthStatus();
        
        alert("logging out");
        
        // Agar aap chahte ho ki logout ke baad page bilkul fresh ho jaye
        // toh niche wali line ko uncomment kar dena:
        // location.reload(); 

    } catch (err) {
        console.error("Logout error:", err.message);
        alert("logout error try again");
    }
}
// --- 3. Product Loading & Rendering (Updated for new Columns) ---
async function loadProducts() {
    console.log("Product fetching from supabase...");
    
    try {
        // Logic: Pehle check karenge data aa bhi raha hai ya nahi
        // Bina filter ke fetch karke dekhte hain pehle
        const { data, error } = await _supabase
            .from('products')
            .select('*')
            .order('created_at', { ascending: false });

        if (error) {
            console.error("Database Error:", error.message);
            const grid = document.getElementById('productGrid');
            if (grid) grid.innerHTML = `<p style="text-align:center; color:red;">Database Error: ${error.message}</p>`;
            return;
        }

        console.log("Total Products in DB:", data.length);

        // Sirf Approved products ko filter karein (JS level par taaki error na aaye)
        // Agar aap chahte hain ki bina approve kiye bhi dikhein toh niche wali line ko comment kar dena
        const approvedProducts = data.filter(p => p.is_approved === true || p.is_approved === 'true');

        console.log("Approved Products:", approvedProducts.length);

        allProductsData = approvedProducts;
        
        // Agar filter ke baad data zero ho gaya, toh user ko message dikhao
        if (allProductsData.length === 0 && data.length > 0) {
            console.warn("Bhai, products toh hain par approved nahi hain!");
            displayProducts([], 'productGrid', "Sare products pending approval mein hain! ⏳");
        } else {
            displayProducts(allProductsData, 'productGrid');
        }

    } catch (err) {
        console.error("Unexpected Error:", err);
    }
}

function displayProducts(products, elementId, customMsg = "Item not founded🛒") {
    const grid = document.getElementById(elementId);
    if (!grid) {
        console.error(`ID '${elementId}' wala element HTML mein nahi mila!`);
        return;
    }
    
    grid.innerHTML = ""; 
    if (!products || products.length === 0) {
        grid.innerHTML = `<p style="grid-column: 1/-1; text-align: center; padding: 50px; font-weight: bold; color: #666;">${customMsg}</p>`;
        return;
    }

    products.forEach(p => {
        // Safe mapping - agar koi value null ho toh crash na kare
        const pPrice = p.price || 0;
        const pMrp = p.mrp || pPrice;
        const pTitle = p.title || "No Title";
        const displayImg = p.img_front || 'placeholder.jpg'; 
        const stockQty = p.stock_quantity || 0;
        const pCategory = p.category_main || 'General';

        grid.innerHTML += `
            <div class="product-card" onclick="window.location.href='product.html?id=${p.id}'" style="cursor:pointer; position: relative;">
                <div class="img-container">
                    <img src="${displayImg}" alt="${pTitle}" onerror="this.src='https://via.placeholder.com/150'">
                </div>
                <div class="p-details">
                    <span style="font-size: 10px; color: #4361ee; font-weight: bold; text-transform: uppercase;">${pCategory}</span>
                    <h3 class="p-title" style="margin: 5px 0; font-size: 14px; color: #333;">${pTitle}</h3>
                    <div class="price-section" style="margin-bottom: 8px;">
                        <span class="p-price" style="color: #2b2d42; font-weight: 700;">₹${pPrice}</span>
                        <span class="p-mrp" style="text-decoration: line-through; color: #999; font-size: 12px; margin-left: 5px;">₹${pMrp}</span>
                    </div>
                    <p style="font-size: 11px; margin: 5px 0; color: ${stockQty > 0 ? '#2ec4b6' : '#e71d36'}; font-weight: 600;">
                        ${stockQty > 0 ? `In Stock (${stockQty})` : 'Out of Stock'}
                    </p>
                    <button class="add-to-cart-btn" 
                        onclick="event.stopPropagation(); addToCart('${p.id}', '${pTitle.replace(/'/g, "\\'")}', ${pPrice}, '${displayImg}')"
                        style="${stockQty <= 0 ? 'background: #cbd5e0; cursor: not-allowed;' : 'background: #4361ee;'}"
                        ${stockQty <= 0 ? 'disabled' : ''}>
                        ${stockQty > 0 ? 'Add to Cart' : 'Sold Out'}
                    </button>
                </div>
            </div>`;
    });
}
// --- 4. Search & Filter (Updated for 'title' and 'category_main') ---
function searchProduct() {
    const term = document.getElementById('searchInput').value.toLowerCase().trim();
    const filtered = allProductsData.filter(p => 
        (p.title || "").toLowerCase().includes(term) || 
        (p.category_main || "").toLowerCase().includes(term) ||
        (p.category_sub || "").toLowerCase().includes(term)
    );
    displayProducts(filtered, 'productGrid');
}

async function filterCategory(categoryName) {
    const shopSection = document.getElementById('shop');
    if(shopSection) shopSection.scrollIntoView({ behavior: 'smooth' });

    const { data, error } = await _supabase
        .from('products')
        .select('*')
        .eq('category_main', categoryName)
        .eq('is_approved', true);

    if (!error) displayProducts(data, 'productGrid');
}

// --- 5. Cart Logic (Database Based) ---
function toggleCart() {
    const sideCart = document.getElementById('sideCart');
    if(sideCart) {
        sideCart.classList.toggle('active');
        if(sideCart.classList.contains('active')) loadSideCart();
    }
}

async function addToCart(id, name, price, img) {
    const { data: { session } } = await _supabase.auth.getSession();
    
    if (!session) {
        alert("Bhai, pehle login karo tabhi cart save hoga!");
        window.location.href = 'login.html';
        return;
    }

    const userId = session.user.id;

    try {
        const { data: existingItem } = await _supabase
            .from('cart')
            .select('*')
            .eq('user_id', userId)
            .eq('product_id', id)
            .maybeSingle();

        if (existingItem) {
            await _supabase.from('cart').update({ quantity: existingItem.quantity + 1 }).eq('id', existingItem.id);
        } else {
            await _supabase.from('cart').insert([{ 
                user_id: userId, product_id: id, name: name, 
                price: parseFloat(price), img: img, quantity: 1 
            }]);
        }
        alert("Cart mein add ho gaya! 🚀");
        updateCartBadge(userId);
        loadSideCart();
    } catch (err) {
        console.error("Cart error:", err.message);
    }
}

async function loadSideCart() {
    const { data: { session } } = await _supabase.auth.getSession();
    if (!session) return;

    const { data: cartData } = await _supabase.from('cart').select('*').eq('user_id', session.user.id);
    const container = document.getElementById('cartItems');
    if(!container) return;

    if (cartData && cartData.length > 0) {
        let subtotal = 0;
        container.innerHTML = cartData.map(item => {
            subtotal += (item.price * item.quantity);
            return `
                <div class="cart-item" style="display:flex; gap:10px; padding:10px; border-bottom:1px solid #eee; align-items:center;">
                    <img src="${item.img}" style="width:50px; height:50px; object-fit:cover; border-radius:5px;">
                    <div style="flex:1">
                        <h4 style="margin:0; font-size:14px;">${item.name}</h4>
                        <p style="margin:0; font-size:12px; color:#666;">₹${item.price} x ${item.quantity}</p>
                    </div>
                    <button onclick="deleteCartItem('${item.id}')" style="border:none; background:none; color:red; cursor:pointer;"><i class="fas fa-trash"></i></button>
                </div>`;
        }).join('');
        updateSummary(subtotal);
    } else {
        container.innerHTML = `<div class="empty-msg">Tera Cart khali hai bhai! 🛒</div>`;
        updateSummary(0);
    }
}

async function deleteCartItem(id) {
    const { error } = await _supabase.from('cart').delete().eq('id', id);
    if (!error) loadSideCart();
}

function updateSummary(subtotal) {
    const delivery = (subtotal > 500 || subtotal === 0) ? 0 : 40;
    const grandTotal = subtotal + delivery;

    document.getElementById('subtotal').innerText = `₹${subtotal}`;
    document.getElementById('delivery').innerText = delivery === 0 ? "FREE" : `₹${delivery}`;
    document.getElementById('grand-total').innerText = `₹${grandTotal}`;
    
    const progressFill = document.getElementById('progress-fill');
    if(progressFill) {
        const percent = (subtotal / 500) * 100;
        progressFill.style.width = Math.min(percent, 100) + "%";
        document.getElementById('progress-text').innerHTML = subtotal >= 500 ? "<b>Free Delivery Unlocked!</b>" : `Add ₹${500 - subtotal} more for <b>FREE Delivery</b>`;
    }
}

async function updateCartBadge(userId) {
    const { data } = await _supabase.from('cart').select('quantity').eq('user_id', userId);
    const cartBadge = document.getElementById('cart-count');
    const headerBadge = document.getElementById('cart-count-header');
    
    if (data && cartBadge) {
        const total = data.reduce((acc, item) => acc + item.quantity, 0);
        cartBadge.innerText = total;
        if(headerBadge) headerBadge.innerText = `(${total})`;
    }
}

// --- 6. Smart Recommendations ---
// --- 6. Smart Recommendations ---
async function loadSmartRecommendations() {
    try {
        const { data, error } = await _supabase
            .from('products')
            .select('*')
            .eq('is_approved', true)
            .limit(4);
            
        if (error) throw error;

        const recSection = document.getElementById('recommendations');
        // Yahan 'recommendedGrid' ka hi use hona chahiye
        if (data && data.length > 0) {
            if(recSection) recSection.style.display = 'block';
            displayProducts(data, 'recommendedGrid');
        }
    } catch (err) {
        console.error("Recommendations error:", err.message);
    }
}

// --- 7. Initialization ---
window.addEventListener('DOMContentLoaded', async () => {
    // Sabse pehle user ka login status check karo
    await checkAuthStatus(); 
    
    // Phir main products load karo jo 'productGrid' mein jayenge
    await loadProducts();
    
    // Sabse aakhri mein recommendations load karo
    loadSmartRecommendations();
});

// Real-time Auth State Listener (Sirf UI buttons ke liye)
_supabase.auth.onAuthStateChange((event, session) => {
    // Isme 'loadProducts' ko dobara mat bulana, varna items double ho jayenge
    checkAuthStatus();
});