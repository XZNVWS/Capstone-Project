const Joi = require('joi');

const createOrderSchema = Joi.object({
  customer_name: Joi.string().trim().min(2).required().messages({
    'string.empty': 'Nama pelanggan wajib diisi',
    'any.required': 'Nama pelanggan wajib diisi'
  }),
  contact: Joi.string().trim().min(5).required().messages({
    'string.empty': 'Kontak pelanggan wajib diisi',
    'any.required': 'Kontak pelanggan wajib diisi'
  }),
  product_name: Joi.string().trim().min(2).required().messages({
    'string.empty': 'Nama produk wajib diisi',
    'any.required': 'Nama produk wajib diisi'
  }),
  custom_spec: Joi.string().trim().min(2).required().messages({
    'string.empty': 'Spesifikasi custom wajib diisi',
    'any.required': 'Spesifikasi custom wajib diisi'
  }),
  quantity: Joi.number().integer().min(1).required().messages({
    'number.min': 'Kuantitas minimal 1',
    'any.required': 'Kuantitas wajib diisi'
  }),
  unit_price: Joi.number().positive().required().messages({
    'number.positive': 'Harga satuan harus lebih dari 0',
    'any.required': 'Harga satuan wajib diisi'
  }),
  dp_amount: Joi.number().min(0).default(0).messages({
    'number.min': 'Nominal DP tidak boleh negatif'
  }),
  shipping_address: Joi.string().trim().min(5).required().messages({
    'string.empty': 'Alamat pengiriman wajib diisi',
    'any.required': 'Alamat pengiriman wajib diisi'
  })
});

const updateStatusSchema = Joi.object({
  status: Joi.string()
    .valid('DP', 'Produksi', 'Pelunasan', 'Siap Kirim')
    .required()
    .messages({
      'any.only': 'Status harus salah satu dari: DP, Produksi, Pelunasan, Siap Kirim',
      'any.required': 'Status baru wajib diisi'
    }),
  additional_payment: Joi.number().min(0).default(0),
  note: Joi.string().trim().allow('', null)
});

module.exports = { createOrderSchema, updateStatusSchema };