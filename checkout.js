// 1. Supabase Initialization (Safe Mode with Auto-Retry)
const supabaseUrl = 'https://bzdqxfxjugirfixcpgxg.supabase.co'; 
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImJ6ZHF4ZnhqdWdpcmZpeGNwZ3hnIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzI4Nzc0MjMsImV4cCI6MjA4ODQ1MzQyM30.QyS9xsTCPcjjTyraFA3JOAJW2_siMcaIpOvFRVEwD3E'; 
let _supabase;

function initSupabase() {
    if (typeof supabase !== 'undefined') {
        _supabase = supabase.createClient(supabaseUrl, supabaseKey);
        console.log("Supabase Connection: Success! 🔥");
    } else {
        setTimeout(initSupabase, 500);
    }
}
initSupabase();

// --- 2. Data Retrieval ---
let cart = null;
const directBuyData = localStorage.getItem('pendingOrder');
const cartData = localStorage.getItem('umaCart');

if (directBuyData) {
    cart = JSON.parse(directBuyData);
} else if (cartData) {
    let cartArray = JSON.parse(cartData) || [];
    cart = cartArray.length > 0 ? cartArray[0] : null;
}

document.addEventListener('DOMContentLoaded', () => {
    if (cart) {
        loadorderSummary();
        calculateTotal();
    } else {
        alert("Bhai, order ki details nahi mili! Pehle product select karein.");
        window.location.href = "index.html";
    }
});

function loadorderSummary() {
    const container = document.getElementById('orderItems');
    if(!container) return; 

    const pName = cart.product_name || cart.title || cart.name || "Product";
    
    // UPDATE: Added database column names (img_front, img_back etc.) to the fallback list
    const pImg = cart.img_front || cart.img_back || cart.imageUrl_front || cart.image_url || (cart.images && cart.images[0]) || 'https://via.placeholder.com/150';
    
    const realPrice = parseFloat(cart.price) || 0;
    const fakePrice = parseFloat(cart.mrp) || (realPrice + 50); 
    const qty = cart.selectedQty || 1;

    const totalReal = realPrice * qty;
    const totalFake = fakePrice * qty;
    const totalSavings = totalFake - totalReal;

    container.innerHTML = `
        <div style="display: flex; gap: 15px; align-items: center; width: 100%;">
            <img src="${pImg}" alt="Product" style="width:85px; height:85px; border-radius:10px; object-fit: contain; border: 1px solid #f0f0f0;" onerror="this.src='https://via.placeholder.com/150'">
            <div style="flex: 1;">
                <div style="font-weight:600; font-size:16px; margin-bottom: 4px; color: #212121;">${pName}</div>
                <div style="font-size: 14px; margin-bottom: 2px;">
                    Price: <span style="text-decoration: line-through; color: #878787;">₹${fakePrice}</span> 
                    <b style="color: #000; margin-left: 5px;">₹${realPrice}</b>
                </div>
                <div style="font-size: 14px; color: #878787;">Quantity: <b>${qty}</b></div>
                <div style="font-weight:700; color:#388e3c; font-size: 13px; margin-top: 6px; background: #e8f5e9; display: inline-block; padding: 3px 10px; border-radius: 4px;">
                    You Save: ₹${totalSavings}
                </div>
            </div>
        </div>
    `;
}

function calculateTotal() {
    if (!cart) return;

    const realPrice = parseFloat(cart.price) || 0;
    const fakePrice = parseFloat(cart.mrp) || (realPrice + 50);
    const qty = cart.selectedQty || 1;

    const itemsRealTotal = realPrice * qty;
    const itemsFakeTotal = fakePrice * qty;
    const totalSavings = itemsFakeTotal - itemsRealTotal;

    const distance = parseFloat(document.getElementById('distanceKm').value) || 0;
    const deliveryCharge = distance * 2; 
    const portalFee = 5; 

    const totalPayable = itemsRealTotal + deliveryCharge + portalFee;

    document.getElementById('itemsTotal').innerText = `₹${itemsRealTotal}`;
    document.getElementById('deliveryCharge').innerText = `₹${deliveryCharge}`;
    document.getElementById('portalFee').innerText = `₹${portalFee}`;
    document.getElementById('finalTotal').innerText = `₹${totalPayable}`;

    const savingsDiv = document.getElementById('totalSavingsAmount');
    if (savingsDiv) {
        savingsDiv.innerHTML = `Bhai, is order par tune <b style="color:#388e3c;">₹${totalSavings}</b> bacha liye!`;
    }
}
function toggleQR(show) {
    const qrSection = document.getElementById('qrSection');
    if(qrSection) {
        qrSection.style.display = show ? 'block' : 'none';
    }
}

/// --- UPDATED PROCESS ORDER (FIXED) ---
async function processorder() {
    console.log("Order Process Shuru...");

    try {
        // --- LOGIC 1: PURANA DATA FETCH (PEHLE JAISA) ---
        const name = document.getElementById('custName').value.trim();
        const mobile = document.getElementById('custMobile').value.trim();
        const villageElement = document.getElementById('villageSelect');
        const distanceKm = document.getElementById('distanceKm').value;
        
        let village = "";
        if (villageElement && villageElement.value !== "") {
            village = villageElement.value; 
        } else if (distanceKm) {
            village = "Auto-Detected (GPS)"; 
        }

        const paymentOption = document.querySelector('input[name="payment"]:checked');
        const paymentMethod = paymentOption ? paymentOption.value : "COD";

        const finalAmtRaw = document.getElementById('finalTotal').innerText;
        const finalAmt = parseFloat(finalAmtRaw.replace(/[^\d.-]/g, '')) || 0;

        // --- LOGIC 2: NAYA EMAIL FETCH (CRORE USERS SETUP) ---
        const { data: { user } } = await _supabase.auth.getUser();
        const orderEmail = user?.email || localStorage.getItem('userEmail') || localStorage.getItem('email');

        // --- LOGIC 3: VALIDATION (PEHLE JAISA + EMAIL CHECK) ---
        if(!name || !mobile || !village) {
            alert("Bhai, Name, Mobile aur Village select karna zaroori hai!");
            return;
        }

        if(!orderEmail) {
            alert("Bhai, order track karne ke liye login/email zaroori hai!");
            return;
        }

        if(!_supabase || !cart) {
            alert("System error: Cart ya Supabase connect nahi hai.");
            return;
        }

        const pName = cart.product_name || cart.title || cart.name || "Unknown Product";
        const pImg = cart.imageUrl_front || cart.image_url || (cart.images && cart.images[0]) || "";
        const sId = cart.seller_id || cart.sellerId || (cart.sellers && cart.sellers.id) || null;

        if (!sId) {
            alert("Error: Seller ID nahi mili.");
            return; 
        }

        // --- LOGIC 4: SUPABASE INSERT (MERGED) ---
        const { data, error } = await _supabase
            .from('orders')
            .insert([{ 
                customer_name: name, 
                mobile: mobile, 
                customer_email: orderEmail, // Naya addition
                village: village, 
                product_name: pName,
                product_image: pImg, 
                quantity: cart.selectedQty || 1,
                total_amount: finalAmt, 
                payment_method: paymentMethod,
                status: 'Pending', // Capital 'P' SQL constraint ke liye
                seller_id: sId,
                created_at: new Date().toISOString()
            }])
            .select(); // ID nikaalne ke liye select() zaroori hai

        // --- LOGIC 5: SUCCESS & REDIRECT ---
        if (!error && data && data.length > 0) {
            const newOrderId = data[0].id; 
            
            alert(`Order Successful! ✅ Village: ${village}`);
            
            // Cleanup
            localStorage.removeItem('umaCart');
            localStorage.removeItem('pendingOrder');
            
            // Redirect with ID (Taki tracking sahi chale)
            window.location.href = `tracking.html?id=${newOrderId}`; 
            
        } else {
            console.error("Supabase Error Details:", error);
            alert("Order save nahi ho paya! Detail: " + (error ? error.message : "Data response issue"));
        }

    } catch (err) {
        console.error("Unexpected Error:", err);
        alert("Bhai, code crash ho gaya: " + err.message);
    }
}
const KHIRKIYA_LAT = 22.165361;
const KHIRKIYA_LONG = 76.863056;

// Page load par detect shuru
window.addEventListener('load', autoDetectLocation);

function autoDetectLocation() {
    const status = document.getElementById('locationStatus');
    const villageSelect = document.getElementById('villageSelect');

    if (navigator.geolocation) {
        status.innerText = "Sahi location dhoond rahe hain... 📡";
        navigator.geolocation.getCurrentPosition(
            (position) => {
                const dist = calculateDistance(KHIRKIYA_LAT, KHIRKIYA_LONG, position.coords.latitude, position.coords.longitude);
                
                // Agar 30 KM se zyada hai, toh manual list dikhao
                if (dist > 30) {
                    status.innerText = "Aap kaafi door hain, kripya gaon select karein ⬇️";
                    villageSelect.style.display = "block";
                } else {
                    document.getElementById('distanceKm').value = dist.toFixed(2);
                    status.innerText = `Location mil gayi! (${dist.toFixed(1)} KM door) ✅`;
                    status.style.color = "green";
                    villageSelect.style.display = "none"; // GPS sahi hai toh list chhupa do
                    calculateFinalBill(dist);
                }
            },
            () => {
                // GPS Permission nahi mili ya signal nahi hai
                status.innerText = "GPS kaam nahi kar raha. Gaon manually chunein ⬇️";
                villageSelect.style.display = "block";
            }
        );
    } else {
        status.innerText = "Browser GPS support nahi karta. List se chunein ⬇️";
        villageSelect.style.display = "block";
    }
}

function manualVillageSelect() {
    const select = document.getElementById('villageSelect');
    if(select.value === "") return;
    
    const dist = parseFloat(select.options[select.selectedIndex].getAttribute('data-dist'));
    document.getElementById('distanceKm').value = dist;
    document.getElementById('locationStatus').innerText = `Selected Village: ${select.value} (${dist} KM)`;
    calculateFinalBill(dist);
}

function calculateFinalBill(distance) {
    let itemTotal = parseFloat(document.getElementById('itemsTotal').innerText.replace('₹', '')) || 0;
    let deliveryCharge = 0;
    let portalFee = 5;

    // 1. Khirkiya Town (0-4 km) Special Rate
    if (distance <= 4) {
        if (itemTotal <= 199) deliveryCharge = 30;
        else if (itemTotal <= 399) deliveryCharge = 20;
        else deliveryCharge = 0; // FREE Delivery
    } 
    // 2. Zone Wise Logic for Villages
    else if (distance <= 5) deliveryCharge = 30;
    else if (distance <= 8) deliveryCharge = 40;
    else if (distance <= 10) deliveryCharge = 45;
    else if (distance <= 12) deliveryCharge = 50;
    else if (distance <= 16) deliveryCharge = 70;
    else if (distance <= 20) deliveryCharge = 90;
    else deliveryCharge = 120; // 20+ KM

    const total = itemTotal + deliveryCharge + portalFee;

    // UI Update
    document.getElementById('deliveryCharge').innerText = `₹${deliveryCharge}`;
    document.getElementById('portalFee').innerText = `₹${portalFee}`;
    document.getElementById('finalTotal').innerText = `₹${total.toFixed(2)}`;
    
    // Savings label
    const savings = document.getElementById('totalSavingsAmount');
    if(deliveryCharge === 0 && distance <= 4) {
        savings.innerHTML = `<b style="color:#10b981;">YAY! Free Delivery Lag gayi! 🥳</b>`;
    } else {
        savings.innerHTML = "";
    }
}

function calculateDistance(lat1, lon1, lat2, lon2) {
    const R = 6371;
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLon = (lon2 - lon1) * Math.PI / 180;
    const a = Math.sin(dLat/2) * Math.sin(dLat/2) + Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * Math.sin(dLon/2) * Math.sin(dLon/2);
    return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
}
