// 1. Supabase Initialization
const SUPABASE_URL = 'https://bzdqxfxjugirfixcpgxg.supabase.co';
const SUPABASE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImJ6ZHF4ZnhqdWdpcmZpeGNwZ3hnIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzI4Nzc0MjMsImV4cCI6MjA4ODQ1MzQyM30.QyS9xsTCPcjjTyraFA3JOAJW2_siMcaIpOvFRVEwD3E';

// _supabase hamesha window object se initialize karein
const _supabase = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);

// 2. URL se Seller ID nikalna
const urlParams = new URLSearchParams(window.location.search);
const sellerId = urlParams.get('id'); 

if (!sellerId) {
    alert("Seller ID not found!");
}

document.addEventListener('DOMContentLoaded', () => {
    if (sellerId) {
        loadShopProfile();
        loadShopProducts();
        loadShopReviews();
    }
});

// --- SECTION A: SHOP PROFILE FETCH ---
async function loadShopProfile() {
    try {
        const { data, error } = await _supabase
            .from('seller_profiles') 
            .select('*')
            .eq('id', sellerId)
            .single();

        if (error) throw error;

        if (data) {
            // --- Purana Logic (Waisa ka Waisa hi hai) ---
            if(document.getElementById('shopName')) document.getElementById('shopName').innerText = data.shop_name;
            if(document.getElementById('shopLogo')) document.getElementById('shopLogo').src = data.shop_logo_url || 'default-logo.png';
            if(document.getElementById('shopBanner')) document.getElementById('shopBanner').src = data.shop_banner_url || 'default-banner.png';
            if(document.getElementById('shopRating')) document.getElementById('shopRating').innerText = data.trust_score || '4.8';
            if(document.getElementById('shopAddress')) document.getElementById('shopAddress').innerText = `${data.city || ''}, ${data.pincode || ''}`;
            if(document.getElementById('joinedDate')) {
                document.getElementById('joinedDate').innerText = new Date(data.created_at).toLocaleDateString('en-IN', { month: 'short', year: 'numeric' });
            }

            // --- Naya Update: Favorite Button ko Dynamic banaya ---
            // Isse button 'SELLER_ID_HERE' ki jagah asli ID use karega
            const favBtn = document.querySelector('button[onclick*="toggleFavorite"]');
            if(favBtn) {
                favBtn.setAttribute('onclick', `toggleFavorite('${sellerId}')`);
            }
        }
    } catch (err) {
        console.error("Profile Load Error:", err.message);
    }
}
// --- SECTION B: PRODUCTS FETCH (SABHI LOGICS KE SAATH) ---
async function loadShopProducts() {
    const grid = document.getElementById('productsGrid');
    if(!grid) return;

    try {
        const { data, error } = await _supabase
            .from('products') 
            .select('*')
            .eq('seller_id', sellerId); 

        if (error) throw error;

        if(document.getElementById('totalProducts')) document.getElementById('totalProducts').innerText = data.length;

        if (data.length === 0) {
            grid.innerHTML = "<p style='grid-column: 1/-1; text-align:center; padding: 20px;'>Is shop par abhi koi products nahi hain.</p>";
            return;
        }

        grid.innerHTML = data.map(product => {
            // 1. Price aur Discount calculate karo
            const price = parseFloat(product.price) || 0;
            const mrp = parseFloat(product.mrp) || 0;
            const discount = (mrp > price) ? Math.round(((mrp - price) / mrp) * 100) : 0;
            
            // 2. SMART IMAGE LOGIC (Updated to check img_front and img_back)
            let displayImg = 'https://via.placeholder.com/300?text=No+Image';
            
            try {
                // Priority Check: img_front -> images array -> imageUrl_front -> image_url
                if (product.img_front) {
                    displayImg = product.img_front;
                } else if (product.img_back) {
                    displayImg = product.img_back;
                } else if (product.images) {
                    if (Array.isArray(product.images) && product.images.length > 0) {
                        displayImg = product.images[0];
                    } else if (typeof product.images === 'string') {
                        if (product.images.startsWith('[') || product.images.startsWith('{')) {
                            const parsed = JSON.parse(product.images);
                            displayImg = Array.isArray(parsed) ? parsed[0] : parsed;
                        } else {
                            displayImg = product.images; 
                        }
                    }
                } else if (product.imageUrl_front) {
                    displayImg = product.imageUrl_front;
                } else if (product.image_url) {
                    displayImg = product.image_url;
                }
            } catch (e) {
                console.warn("Image parsing failed, using fallback", e);
            }

            // 3. HTML Return
            return `
                <div class="product-card" onclick="window.location.href='product_details.html?id=${product.id}'" style="cursor:pointer;">
                    ${discount > 0 ? `<div class="discount-tag">${discount}% OFF</div>` : ''}
                    
                    <div class="product-img-box">
                        <img src="${displayImg}" 
                             alt="${product.product_name || product.title}" 
                             onerror="this.src='https://via.placeholder.com/300?text=Image+Not+Found'">
                    </div>

                    <div class="product-details">
                        <span class="cat-label">${product.category || 'General'}</span>
                        <h4 class="prod-name">${product.product_name || product.title}</h4>
                        
                        <div class="price-row">
                            <span class="curr-price">₹${price}</span>
                            ${mrp > price ? `<span class="old-price">₹${mrp}</span>` : ''}
                        </div>

                        <div class="stock-info ${product.stock > 0 || product.stock_quantity > 0 ? 'in' : 'out'}">
                            ${(product.stock > 0 || product.stock_quantity > 0) ? `<i class="fas fa-check-circle"></i> In Stock` : `<i class="fas fa-times-circle"></i> Out of Stock`}
                        </div>

                        <div class="card-btns">
                            <button class="buy-btn" style="width: 100%;" onclick="event.stopPropagation(); window.location.href='checkout.html?id=${product.id}&price=${price}'">
                                <i class="fas fa-shopping-cart"></i> Buy Now
                            </button>
                        </div>
                    </div>
                </div>
            `;
        }).join('');
    } catch (err) {
        console.error("Products Load Error:", err.message);
        grid.innerHTML = "<p>Data not loaded.</p>";
    }
}

// --- SECTION C: REVIEW SUBMISSION (LOGIC PRESERVED) ---
window.submitUserReview = async function() {
    const comment = document.getElementById('reviewComment').value;
    const ratingInput = document.querySelector('input[name="rate"]:checked');
    const fileInput = document.getElementById('reviewImgInput');
    
    if (!ratingInput || !comment) return alert("Rating and Comment are required!");

    const rating = ratingInput.value;
    let imgUrl = "";

    try {
        if (fileInput && fileInput.files.length > 0) {
            const file = fileInput.files[0];
            const fileExt = file.name.split('.').pop();
            const fileName = `rev_${Date.now()}.${fileExt}`;
            const filePath = `reviews/${fileName}`;

            let { error: uploadError } = await _supabase.storage
                .from('shop-assets') 
                .upload(filePath, file);

            if (!uploadError) {
                const { data: publicUrlData } = _supabase.storage.from('shop-assets').getPublicUrl(filePath);
                imgUrl = publicUrlData.publicUrl;
            }
        }

        const { error } = await _supabase
            .from('reviews')
            .insert([{
                seller_id: sellerId,
                rating: parseInt(rating),
                comment: comment,
                review_img: imgUrl,
                created_at: new Date()
            }]);

        if (error) throw error;

        alert("Review submitted!");
        location.reload();
    } catch (err) {
        alert("Error: " + err.message);
    }
}

// --- SECTION D: LOAD REVIEWS (LOGIC PRESERVED) ---
async function loadShopReviews() {
    const container = document.getElementById('allReviewsContainer');
    if(!container) return;

    try {
        const { data, error } = await _supabase
            .from('reviews')
            .select('*')
            .eq('seller_id', sellerId)
            .order('created_at', { ascending: false });

        if (error) throw error;

        if (data.length === 0) {
            container.innerHTML = "<p style='text-align:center;'>No reviews yet.</p>";
            return;
        }

        container.innerHTML = data.map(rev => `
            <div class="review-item" style="border-bottom: 1px solid #eee; padding: 15px 0;">
                <div style="color: #f1c40f;">${'⭐'.repeat(rev.rating)}</div>
                <p><strong>Customer:</strong> ${rev.comment}</p>
                ${rev.review_img ? `<img src="${rev.review_img}" style="width:100px; border-radius:8px;">` : ''}
                <small style="color:gray;">${new Date(rev.created_at).toLocaleDateString()}</small>
            </div>
        `).join('');
    } catch (err) {
        console.error("Reviews Load Error:", err.message);
    }
}

// --- SECTION E: UI TABS & ACTIONS ---
window.switchTab = function(tab) {
    const prodGrid = document.getElementById('productsGrid');
    const revSec = document.getElementById('reviewsSection');
    const btns = document.querySelectorAll('.tab-btn');

    if(!prodGrid || !revSec) return;

    btns.forEach(b => b.classList.remove('active'));

    if (tab === 'products') {
        prodGrid.style.display = 'grid';
        revSec.style.display = 'none';
        if(btns[0]) btns[0].classList.add('active');
    } else {
        prodGrid.style.display = 'none';
        revSec.style.display = 'block';
        if(btns[1]) btns[1].classList.add('active');
    }
}

window.contactSeller = function() {
    window.open(`https://wa.me/910000000000?text=I am interested in your products!`, '_blank');
}

window.toggleFavoriteShop = function() {
    const btn = document.getElementById('favShopBtn');
    if(btn) {
        btn.innerHTML = '<i class="fas fa-heart"></i> Favorited';
        btn.style.color = 'red';
    }
}
// --- STEP 1: Favorite Logic ---
// --- STEP 1: Favorite Logic (FIXED) ---
async function toggleFavorite(shopId) {
    // Yahan _supabase use karein kyunki aapne upar wahi banaya hai
    const { data: { user }, error: authError } = await _supabase.auth.getUser();
    
    if (authError || !user) {
        alert("Bhai, pehle login toh kar lo!");
        return;
    }

    // Database mein entry
    const { error } = await _supabase
        .from('favorites')
        .insert([{ 
            user_id: user.id, 
            shop_id: shopId 
        }]);

    if (error) {
        if (error.code === '23505') {
            alert("Aapne pehle hi is shop ko favourite kiya hua hai!");
        } else {
            console.error("Galti hui:", error.message);
        }
    } else {
        alert("Shop Favourite list mein add ho gayi! ❤️");
        // Button ka UI badalne ke liye
        const btn = document.querySelector('.shop-header-flex button');
        if(btn) btn.innerHTML = '<i class="fas fa-heart" style="color:red;"></i> Favorited';
    }
}
updateTrustScore(sellerId);