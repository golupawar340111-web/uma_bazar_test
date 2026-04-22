// 1. Supabase Initialization
const supabaseUrl = 'https://bzdqxfxjugirfixcpgxg.supabase.co'; 
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImJ6ZHF4ZnhqdWdpcmZpeGNwZ3hnIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzI4Nzc0MjMsImV4cCI6MjA4ODQ1MzQyM30.QyS9xsTCPcjjTyraFA3JOAJW2_siMcaIpOvFRVEwD3E'; 
const _supabase = supabase.createClient(supabaseUrl, supabaseKey);

let currentProduct = null;
// --- UPDATE: Quantity persistence logic ---
// --- UPDATE: Product-specific Quantity persistence logic ---
const urlParams = new URLSearchParams(window.location.search);
const productId = urlParams.get('id');

// Har product ki apni alag key hogi: qty_123
let quantity = parseInt(localStorage.getItem(`qty_${productId}`)) || 1;
// --- SMART TRACKING FUNCTION ---
function trackUserInterest(category) {
    if (!category) return;
    let interests = JSON.parse(localStorage.getItem('userInterests')) || {};
    interests[category] = (interests[category] || 0) + 1;
    localStorage.setItem('userInterests', JSON.stringify(interests));
    console.log("🎯 Tracking Interest in:", category);
}

async function loadProduct() {
    if (!productId) {
        alert("product ID not found in URL!");
        return;
    }

    // --- PURANA LOGIC: Quantity persistence (Unchanged) ---
    const qtyVal = document.getElementById('qtyVal');
    if (qtyVal) qtyVal.innerText = quantity;

    // --- UPDATED QUERY: Linking seller_profiles with Foreign Key ---
    // Note: products table mein seller_id column hona chahiye jo seller_profiles(id) se juda ho
    const { data, error } = await _supabase
        .from('products')
        .select(`
            *,
            seller_profiles (
                id,
                shop_name,
                city
            )
        `)
        .eq('id', productId)
        .single();

    if (error) {
        console.error("❌ Error fetching product:", error.message);
        return;
    }

    if (data) {
        currentProduct = data;
        
        // --- PURANA LOGIC: Smart Tracking (Unchanged) ---
        if (typeof trackUserInterest === "function") {
            trackUserInterest(data.category);
        }

        // --- PURANA LOGIC: Details Setting ---
        const name = data.product_name || data.title || "No Title";
        const price = data.price || 0;
        const desc = data.description || "No description available.";
        
        safeSetText('pName', name);
        safeSetText('pPrice', price);
        safeSetText('pDesc', desc);

        // --- UPDATED: REAL SELLER NAME & LINK ---
        const shopNameEl = document.getElementById('shopName');
        if (shopNameEl) {
            // Agar database mein relationship mil jati hai
            if (data.seller_profiles) {
                const seller = data.seller_profiles;
                shopNameEl.innerHTML = `<a href="shop_feed.html?id=${seller.id}" style="text-decoration:none; color:#FF9933; cursor:pointer; font-weight:bold;">
                    ${seller.shop_name}, ${seller.city}
                </a>`;
            } else {
                // Agar seller_id null hai ya relationship fail hui, toh default fallback
                shopNameEl.innerText = "UMA BAZAR, Killod"; 
            }
        }

        // --- PURANA LOGIC: IMAGE GALLERY (Unchanged) ---
        let allImages = [];

// 1. Agar 'images' array hai toh use le lo
if (data.images && Array.isArray(data.images) && data.images.length > 0) {
    allImages = data.images;
} else {
    // 2. Database columns ke sahi naam yahan use karo (img_front, img_back, etc.)
    allImages = [
        data.img_front, 
        data.img_back, 
        data.img_left, 
        data.img_right
    ].filter(Boolean); // Jo empty hain unhe nikal dega
}

// 3. Agar kuch nahi mila toh placeholder
if (allImages.length === 0) {
    allImages.push('https://via.placeholder.com/400');
}

// 4. Main Image Set Karo
const mainImg = document.getElementById('mainImg');
if (mainImg) {
    mainImg.src = allImages[0];
}

// 5. Thumbnails Render Karo
const thumbGroup = document.getElementById('thumbGroup');
if (thumbGroup) {
    thumbGroup.innerHTML = allImages.map(imgUrl => `
        <div class="thumb-wrapper" style="display:inline-block; margin-right:5px;">
            <img src="${imgUrl}" 
                 onclick="document.getElementById('mainImg').src='${imgUrl}'" 
                 onerror="this.src='https://via.placeholder.com/60'"
                 style="cursor:pointer; width:60px; height:60px; object-fit:cover; border:1px solid #ddd; border-radius:5px;">
        </div>
    `).join('');
}

        // --- PURANA LOGIC: Stock Status (Unchanged) ---
        const stockEl = document.getElementById('pStock');
        if (stockEl) {
            const isInStock = (data.stock > 0 || data.stock === undefined);
            stockEl.innerText = isInStock ? "● In Stock (2 Hour Delivery)" : "● Out of Stock";
            stockEl.style.color = isInStock ? "#059669" : "#ef4444";
        }
    }
}
// --- QUANTITY UPDATE WITH SMART STORAGE ---
window.updateQty = function(val) {
    quantity = Math.max(1, quantity + val);
    const qtyVal = document.getElementById('qtyVal');
    if (qtyVal) qtyVal.innerText = quantity;

    // Save locally with Product ID so it persists only for THIS product
    if (productId) {
        localStorage.setItem(`qty_${productId}`, quantity);
    }
}
window.buyNow = function() {
    if (!currentProduct) return;
    const orderData = { ...currentProduct, selectedQty: quantity };
    localStorage.setItem('pendingOrder', JSON.stringify(orderData));
    // Jab buy now kar liya toh temp qty clear kar sakte hain ya rehne de sakte hain
    window.location.href = 'checkout.html';
}

// --- PURANE LOGICS (UNCHANGED) ---

function safeSetText(id, text) {
    const el = document.getElementById(id);
    if (el) el.innerText = text;
}

window.addToCart = function() {
    if (!currentProduct) return;
    let cart = JSON.parse(localStorage.getItem('umaCart')) || [];
    let existingIndex = cart.findIndex(item => item.id === currentProduct.id);
    if (existingIndex > -1) {
        cart[existingIndex].selectedQty += quantity;
    } else {
        cart.push({ ...currentProduct, selectedQty: quantity });
    }
    localStorage.setItem('umaCart', JSON.stringify(cart));
    alert("✅ Item Cart mein add ho gaya!");
}

function addToWishlist() {
    if (!currentProduct) return;
    let wishlist = JSON.parse(localStorage.getItem('umaWishlist')) || [];
    const isExist = wishlist.find(item => item.id === currentProduct.id);
    if (!isExist) {
        wishlist.push({
            id: currentProduct.id,
            product_name: currentProduct.product_name || currentProduct.title,
            price: currentProduct.price,
            imageUrl_front: currentProduct.imageUrl_front || (currentProduct.images && currentProduct.images[0])
        });
        localStorage.setItem('umaWishlist', JSON.stringify(wishlist));
        alert("❤️ Wishlist mein add ho gaya!");
    } else {
        alert("Bhai, ye toh pehle se hi wishlist mein hai!");
    }
}

document.addEventListener('DOMContentLoaded', loadProduct);

async function addToCartFromProductPage() {
    try {
        const productId = getProductIdFromURL();
        if (!productId || isNaN(productId)) { 
            alert("Bhai, Product ID nahi mili!"); 
            return; 
        }
        const { data: { session } } = await _supabase.auth.getSession();
        if (!session) { 
            alert("Pehle login kar lo!"); 
            window.location.href = "login.html";
            return; 
        }
        const { error: insError } = await _supabase
            .from('cart')
            .insert([{ 
                user_id: session.user.id, 
                product_id: productId, 
                quantity: quantity // Ab ye updated quantity bhejega
            }]);
        if (insError) throw insError;
        alert("Cart mein add ho gaya!");
        if (typeof updateSideCartUI === "function") updateSideCartUI();
    } catch (err) {
        alert("Galti: " + err.message);
    }
}

function getProductIdFromURL() {
    const params = new URLSearchParams(window.location.search);
    const id = params.get('id');
    return id ? parseInt(id) : null;
}