const supabase = require('../config/supabase');
const { createOrderSchema, updateStatusSchema } = require('../validations/orderValidation');

// POST /api/v1/orders
const createOrder = async (req, res) => {
  const { error, value } = createOrderSchema.validate(req.body, { abortEarly: false });
  if (error) {
    return res.status(400).json({
      status: 'fail',
      message: 'Input pesanan tidak valid',
      errors: error.details.map((d) => d.message)
    });
  }

  const totalPrice = value.quantity * value.unit_price;
  if (value.dp_amount > totalPrice) {
    return res.status(400).json({
      status: 'fail',
      message: 'Nominal DP tidak boleh melebihi total harga pesanan'
    });
  }

  const remainingAmount = totalPrice - value.dp_amount;
  const orderCode = `PO-${Date.now().toString().slice(-6)}`;

  const { data: order, error: insertError } = await supabase
    .from('orders')
    .insert([
      {
        order_code: orderCode,
        customer_name: value.customer_name,
        contact: value.contact,
        product_name: value.product_name,
        custom_spec: value.custom_spec,
        quantity: value.quantity,
        unit_price: value.unit_price,
        total_price: totalPrice,
        dp_amount: value.dp_amount,
        remaining_amount: remainingAmount,
        shipping_address: value.shipping_address,
        status: 'DP'
      }
    ])
    .select()
    .single();

  if (insertError) {
    return res.status(500).json({
      status: 'error',
      message: 'Gagal menyimpan pesanan ke database',
      detail: insertError.message
    });
  }

  await supabase.from('order_status_logs').insert([
    {
      order_id: order.id,
      old_status: null,
      new_status: 'DP',
      note: 'Pesanan PO dibuat'
    }
  ]);

  return res.status(201).json({
    status: 'success',
    message: 'Pesanan PO berhasil dibuat',
    data: order
  });
};

// GET /api/v1/orders?status=DP&search=Rina
const getOrders = async (req, res) => {
  const { status, search } = req.query;

  let query = supabase
    .from('orders')
    .select('*')
    .order('created_at', { ascending: false });

  if (status) {
    query = query.eq('status', status);
  }

  if (search) {
    query = query.or(
      `customer_name.ilike.%${search}%,order_code.ilike.%${search}%,product_name.ilike.%${search}%`
    );
  }

  const { data, error } = await query;

  if (error) {
    return res.status(500).json({
      status: 'error',
      message: 'Gagal mengambil daftar pesanan',
      detail: error.message
    });
  }

  return res.json({
    status: 'success',
    count: data.length,
    data
  });
};

// PATCH /api/v1/orders/:id/status
const updateOrderStatus = async (req, res) => {
  const { id } = req.params;
  const { error, value } = updateStatusSchema.validate(req.body, { abortEarly: false });

  if (error) {
    return res.status(400).json({
      status: 'fail',
      message: 'Input perubahan status tidak valid',
      errors: error.details.map((d) => d.message)
    });
  }

  const { data: existingOrder, error: fetchError } = await supabase
    .from('orders')
    .select('*')
    .eq('id', id)
    .single();

  if (fetchError || !existingOrder) {
    return res.status(404).json({
      status: 'fail',
      message: 'Pesanan tidak ditemukan'
    });
  }

  const newRemaining = Math.max(0, Number(existingOrder.remaining_amount) - value.additional_payment);

  if (value.status === 'Siap Kirim' && newRemaining > 0) {
    return res.status(400).json({
      status: 'fail',
      message: `Status Siap Kirim ditolak karena sisa pembayaran masih Rp${newRemaining.toLocaleString('id-ID')}`
    });
  }

  const { data: updatedOrder, error: updateError } = await supabase
    .from('orders')
    .update({
      status: value.status,
      remaining_amount: newRemaining,
      updated_at: new Date().toISOString()
    })
    .eq('id', id)
    .select()
    .single();

  if (updateError) {
    return res.status(500).json({
      status: 'error',
      message: 'Gagal memperbarui status pesanan',
      detail: updateError.message
    });
  }

  await supabase.from('order_status_logs').insert([
    {
      order_id: id,
      old_status: existingOrder.status,
      new_status: value.status,
      note: value.note || `Status diubah menjadi ${value.status}`
    }
  ]);

  return res.json({
    status: 'success',
    message: 'Status pesanan berhasil diperbarui',
    data: updatedOrder
  });
};

// GET /api/v1/orders/:id
const getOrderById = async (req, res) => {
  const { id } = req.params;

  const { data: order, error: orderError } = await supabase
    .from('orders')
    .select('*')
    .eq('id', id)
    .single();

  if (orderError || !order) {
    return res.status(404).json({
      status: 'fail',
      message: 'Pesanan tidak ditemukan'
    });
  }

  const { data: logs } = await supabase
    .from('order_status_logs')
    .select('*')
    .eq('order_id', id)
    .order('created_at', { ascending: true });

  return res.json({
    status: 'success',
    data: {
      ...order,
      status_logs: logs || []
    }
  });
};

module.exports = { createOrder, getOrders, updateOrderStatus, getOrderById };