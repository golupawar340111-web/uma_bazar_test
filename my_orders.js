const supabaseUrl = 'https://bzdqxfxjugirfixcpgxg.supabase.co';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImJ6ZHF4ZnhqdWdpcmZpeGNwZ3hnIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzI4Nzc0MjMsImV4cCI6MjA4ODQ1MzQyM30.QyS9xsTCPcjjTyraFA3JOAJW2_siMcaIpOvFRVEwD3E';
const _supabase = supabase.createClient(supabaseUrl, supabaseKey);

// Global Variables
let allOrders = []; 

async function initMyOrders() {
    console.log("System Checking for Orders...");
    
    // 1. User details nikalna
    const { data: { session } } = await _supabase.auth.getSession();
    const userEmail = session?.user?.email || localStorage.getItem('userEmail') || localStorage.getItem('email');
    const userMobile = localStorage.getItem('userMobile') || localStorage.getItem('mobile');

    console.log("Debug Info:", { mobile: userMobile, email: userEmail });

    if (!userMobile && !userEmail) {
        const container = document.getElementById('orders-container');
        if(container) container.innerHTML = "<div style='text-align:center; padding:50px;'><h3>Bhai, pehle login karle!</h3><button onclick='window.location.href=\"login.html\"' style='padding:10px 20px; background:#fb641b; color:#fff; border:none; border-radius:5px;'>Login Now</button></div>";
        return;
    }

    // 2. Orders Fetch karna
    await fetchOrders(userMobile, userEmail);

    // 3. Real-time update
    _supabase.channel('any').on('postgres_changes', { event: '*', schema: 'public', table: 'orders' }, () => {
        fetchOrders(userMobile, userEmail);
    }).subscribe();
}

async function fetchOrders(mobile, email) {
    const container = document.getElementById('orders-container');
    if (!container) return;

    // FIX: Yahan se `.eq('email', email)` hata diya hai kyunki wo column tere DB mein nahi hai
    let filterArray = [];
    if (email) filterArray.push(`customer_email.eq.${email}`); // Sirf customer_email use kiya
    if (mobile) filterArray.push(`mobile.eq.${mobile}`);

    let query = _supabase.from('orders').select('*');

    if (filterArray.length > 0) {
        query = query.or(filterArray.join(','));
    }

    const { data, error } = await query.order('created_at', { ascending: false });

    if (error) {
        console.error("Fetch Error:", error.message);
        container.innerHTML = `<p style='color:red; text-align:center;'>Database Error: ${error.message}</p>`;
        return;
    }

    allOrders = data || [];

    if (allOrders.length === 0) {
        container.innerHTML = `
            <div style="text-align:center; padding:40px;">
                <img src="https://cdn-icons-png.flaticon.com/512/4076/4076432.png" style="width:100px; opacity:0.5;">
                <p style="color:#666; margin-top:20px;">Koi order nahi mila.<br>Email: <b>${email || 'N/A'}</b></p>
            </div>`;
        return;
    }

    renderOrders(allOrders);
}

function renderOrders(ordersList) {
    const container = document.getElementById('orders-container');
    if (!container) return;

    container.innerHTML = ordersList.map(order => {
        const status = order.status || 'Pending';
        const statusClass = status.toLowerCase().replace(/\s/g, '-');
        
        return `
        <div class="order-card" onclick="window.location.href='tracking.html?id=${order.id}'" style="cursor:pointer; border:1px solid #eee; margin-bottom:12px; padding:15px; border-radius:10px; background:#fff;">
            <div class="order-header" style="display:flex; justify-content:space-between; margin-bottom:10px;">
                <span style="font-size:12px; color:#878787;">ID: #${order.id}</span>
                <span class="status-badge st-${statusClass}" style="font-weight:bold; font-size:12px;">
                    ${status}
                </span>
            </div>
            <div class="order-body" style="display:flex; gap:15px; align-items:center;">
                <img src="${order.product_image || 'https://via.placeholder.com/100'}" 
                     style="width:70px; height:70px; border-radius:8px; object-fit:contain; background:#f9f9f9;">
                <div style="flex:1;">
                    <h4 style="margin:0; font-size:15px;">${order.product_name}</h4>
                    <p style="margin:5px 0; font-weight:bold;">₹${order.total_amount}</p>
                    <p style="margin:0; font-size:11px; color:#878787;">${new Date(order.created_at).toLocaleDateString()}</p>
                </div>
                <i class="fas fa-chevron-right" style="color:#ccc;"></i>
            </div>
        </div>`;
    }).join('');
}

window.filterOrders = function(status) {
    document.querySelectorAll('.tab-btn').forEach(btn => btn.classList.remove('active'));
    if (status === 'all') {
        renderOrders(allOrders);
    } else {
        const filtered = allOrders.filter(o => o.status === status);
        renderOrders(filtered);
    }
}

window.onload = initMyOrders;