const nodemailer = require('nodemailer');
const config = require('../config');
const logger = require('./logger');

const transporter = nodemailer.createTransport({
  host: config.mail.host,
  port: config.mail.port,
  secure: false,
  auth: config.mail.user ? { user: config.mail.user, pass: config.mail.pass } : undefined,
});

async function sendEmail({ to, subject, html }) {
  try {
    await transporter.sendMail({
      from: config.mail.from,
      to,
      subject,
      html,
    });
    logger.info(`Email sent to ${to}: ${subject}`);
  } catch (err) {
    logger.error(`Failed to send email to ${to}`, { error: err.message });
  }
}

function orderConfirmationEmail(user, order, downloadLinks) {
  const itemsHtml = order.items.map(item =>
    `<tr><td style="padding:8px;border-bottom:1px solid #eee">${item.productName}${item.quantity > 1 ? ` ×${item.quantity}` : ''}</td><td style="padding:8px;border-bottom:1px solid #eee;text-align:right">$${Number(item.price).toFixed(2)}</td></tr>`
  ).join('');

  const linksHtml = downloadLinks.map(link =>
    `<a href="${config.appUrl}/api/downloads/token/${link.token}" style="display:inline-block;background:#4f46e5;color:white;padding:10px 20px;border-radius:8px;text-decoration:none;margin:4px">Download</a>`
  ).join('');

  return {
    to: user.email,
    subject: `Order Confirmed — ${order.orderNumber}`,
    html: `<div style="max-width:600px;margin:auto;font-family:sans-serif">
      <h1 style="color:#4f46e5">Order Confirmed!</h1>
      <p>Thank you, ${user.name}!</p>
      <p>Your order <strong>${order.orderNumber}</strong> has been completed.</p>
      <table style="width:100%;border-collapse:collapse;margin:16px 0">
        <thead><tr><th style="padding:8px;text-align:left;border-bottom:2px solid #4f46e5">Product</th><th style="padding:8px;text-align:right;border-bottom:2px solid #4f46e5">Price</th></tr></thead>
        <tbody>${itemsHtml}</tbody>
        <tfoot><tr><td style="padding:8px;font-weight:bold">Total</td><td style="padding:8px;text-align:right;font-weight:bold">$${Number(order.total).toFixed(2)}</td></tr></tfoot>
      </table>
      <h3>Download Links</h3>
      <div style="margin:16px 0">${linksHtml}</div>
      <p style="color:#666;font-size:12px">Each link has a download limit. If your links expire, you can regenerate them from your account.</p>
    </div>`,
  };
}

function refundApprovedEmail(user, order) {
  return {
    to: user.email,
    subject: `Refund Approved — ${order.orderNumber}`,
    html: `<div style="max-width:600px;margin:auto;font-family:sans-serif">
      <h1 style="color:#4f46e5">Refund Approved</h1>
      <p>Hi ${user.name},</p>
      <p>Your refund for order <strong>${order.orderNumber}</strong> has been approved.</p>
      <p>Amount: <strong>$${Number(order.total).toFixed(2)}</strong></p>
      <p>The amount will be returned to your original payment method within 5-10 business days.</p>
      <p style="color:#666;font-size:12px;">If you have any questions, please contact support.</p>
    </div>`,
  };
}

function refundRejectedEmail(user, order) {
  return {
    to: user.email,
    subject: `Refund Update — ${order.orderNumber}`,
    html: `<div style="max-width:600px;margin:auto;font-family:sans-serif">
      <h1 style="color:#dc2626">Refund Not Approved</h1>
      <p>Hi ${user.name},</p>
      <p>Your refund request for order <strong>${order.orderNumber}</strong> was not approved.</p>
      <p>If you believe this is an error, please contact support.</p>
    </div>`,
  };
}

module.exports = { sendEmail, orderConfirmationEmail, refundApprovedEmail, refundRejectedEmail };
