// Supabase Configuration
const supabaseUrl = 'https://bzdqxfxjugirfixcpgxg.supabase.co';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImJ6ZHF4ZnhqdWdpcmZpeGNwZ3hnIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzI4Nzc0MjMsImV4cCI6MjA4ODQ1MzQyM30.QyS9xsTCPcjjTyraFA3JOAJW2_siMcaIpOvFRVEwD3E';
const _supabase = supabase.createClient(supabaseUrl, supabaseKey);

// Status Map for Messages and Colors
const STATUS_MAP = {
    'Pending': { color: 'st-pending', msg: 'Waiting for seller to accept.' },
    'Accepted': { color: 'st-accepted', msg: 'Good news! Your order has been accepted and is now being prepared.' },
    'Packed': { color: 'st-packed', msg: 'Your order has been carefully packed and is ready for dispatch.' },
    'Ready': { color: 'st-ready', msg: 'Your order is ready and waiting to reach you.' },
    'On Way': { color: 'st-onway', msg: 'Your order is on the way — get ready to receive it!' },
    'Delivered': { color: 'st-delivered', msg: 'Delivered successfully! Thank you for shopping with us.' }
};

// URL se Order ID nikalne ke liye
const urlParams = new URLSearchParams(window.location.search);
const orderId = urlParams.get('id');

async function initTracking() {
    if (!orderId) {
        document.getElementById('tracking-content').innerHTML = "<p style='text-align:center; padding:50px;'>Order ID nahi mili!</p>";
        return;
    }

    fetchOrderDetails();

    _supabase
        .channel('order-updates')
        .on('postgres_changes', 
            { event: 'UPDATE', schema: 'public', table: 'orders', filter: `id=eq.${orderId}` }, 
            (payload) => {
                console.log('Order Updated!', payload.new);
                updateUI(payload.new);
            }
        )
        .subscribe();
}

async function fetchOrderDetails() {
    const { data, error } = await _supabase
        .from('orders')
        .select('*')
        .eq('id', orderId)
        .single();

    if (error) {
        console.error(error);
        return;
    }
    updateUI(data);
}

function updateUI(order) {
    // Basic Details update
    document.getElementById('order-id-val').innerText = `#${String(order.id).slice(-6)}`;
    document.getElementById('item-name').innerText = order.product_name;
    document.getElementById('item-img').src = order.product_image || 'placeholder.jpg';
    document.getElementById('item-price').innerText = `Total: ₹${order.total_amount}`;
    document.getElementById('delivery-address').innerText = `${order.address}, ${order.pincode || ''}`;

    const rawStatus = order.status || 'Pending';
    const statusLower = rawStatus.toLowerCase();
    
    // Sabhi steps reset karein
    const steps = ['step-pending', 'step-accepted', 'step-packed', 'step-ready', 'step-out', 'step-delivered'];
    steps.forEach(id => document.getElementById(id).classList.remove('active', 'completed'));

    // Status Timeline Logic
    if (statusLower === 'pending') {
        activateStep('step-pending');
    } else if (statusLower === 'accepted') {
        completeStep('step-pending');
        activateStep('step-accepted');
    } else if (statusLower === 'packed') {
        completeStep('step-pending');
        completeStep('step-accepted');
        activateStep('step-packed');
    } else if (statusLower === 'ready') {
        completeStep('step-pending');
        completeStep('step-accepted');
        completeStep('step-packed');
        activateStep('step-ready');
    } else if (statusLower === 'on way') {
        completeStep('step-pending');
        completeStep('step-accepted');
        completeStep('step-packed');
        completeStep('step-ready');
        activateStep('step-out');
    } else if (statusLower === 'delivered') {
        steps.forEach(id => completeStep(id));
    }

    // Dynamic Message Update from STATUS_MAP
    // Maan lijiye aapke HTML mein har step ke <p> tag ki ek specific class hai
    // Hum current status ka message dikhane ke liye timeline-step ke p ko update kar sakte hain
    const currentInfo = STATUS_MAP[rawStatus] || STATUS_MAP['Pending'];
    
    // Example: Update the specific message of the current active step
    const activeStepId = getStepIdFromStatus(statusLower);
    const stepElement = document.getElementById(activeStepId);
    if (stepElement) {
        const pTag = stepElement.querySelector('p');
        if (pTag) pTag.innerText = currentInfo.msg;
    }

    // Delivery Partner Details
    const partnerCard = document.getElementById('delivery-partner-card');
    if (order.delivery_boy_name) {
        partnerCard.style.display = 'block';
        document.getElementById('rider-name').innerText = order.delivery_boy_name;
        document.getElementById('rider-call').href = `tel:${order.delivery_boy_phone}`;
    } else {
        partnerCard.style.display = 'none';
    }
}

// Helper function status to ID mapping
function getStepIdFromStatus(status) {
    if (status === 'pending') return 'step-pending';
    if (status === 'accepted') return 'step-accepted';
    if (status === 'packed') return 'step-packed';
    if (status === 'ready') return 'step-ready';
    if (status === 'on way') return 'step-out';
    if (status === 'delivered') return 'step-delivered';
    return 'step-pending';
}

function activateStep(id) {
    const el = document.getElementById(id);
    if (el) el.classList.add('active');
}

function completeStep(id) {
    const el = document.getElementById(id);
    if (el) el.classList.add('completed');
}

window.onload = initTracking;