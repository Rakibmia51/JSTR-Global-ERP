import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios'; 
import { ChevronLeft, ChevronRight } from 'lucide-react';
import API from '../api'; // আপনার Axios/API ক্লায়েন্ট পাথ

const InvoiceList = () => {
  const [invoices, setInvoices] = useState([]);
  const [totalCount, setTotalCount] = useState(0); 
  const [loading, setLoading] = useState(true);
  
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('All'); 
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [limit] = useState(20); 
  
  const navigate = useNavigate();
  const SERVER_URL = import.meta.env.VITE_SERVER_URL || 'http://localhost:3000';

  // 🔄 সার্ভার-সাইড এপিআই কল লজিক
  const fetchInvoices = useCallback(async () => {
    setLoading(true);
    try {
      // রিকোয়েস্ট পাঠানোর সময় সরাসরি প্যারামিটার অবজেক্ট পাস করা
      const response = await axios.get(`${SERVER_URL}/api/invoices`, {
        params: {
          page: currentPage,
          limit: limit,
          search: searchTerm.trim(), // স্পেস ট্রিম করা হলো
          status: statusFilter
        }
      });
      
      if (response.data.success) {
        setInvoices(response.data.data || []);
        setTotalPages(response.data.totalPages || 1);
        setTotalCount(response.data.total || 0);
      }
    } catch (error) {
      console.error("Error fetching invoices:", error);
    } finally {
      setLoading(false);
    }
  }, [currentPage, limit, searchTerm, statusFilter, SERVER_URL]);

  // ডিপেন্ডেন্সি অ্যারে ট্র্যাকিং ফিক্স
  useEffect(() => {
    fetchInvoices();
  }, [currentPage, searchTerm, statusFilter, fetchInvoices]);

  // ইনপুট বক্স লাইভ চেঞ্জ হ্যান্ডলার
  const handleSearchChange = (e) => {
    setSearchTerm(e.target.value);
    setCurrentPage(1); // টাইপ করার সাথে সাথে পেজ ১ এ রিসেট হবে
  };

  // ড্রপডাউন চেঞ্জ হ্যান্ডলার
  const handleStatusChange = (e) => {
    setStatusFilter(e.target.value);
    setCurrentPage(1); // ফিল্টার চেঞ্জ হলে পেজ ১ এ রিসেট হবে
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setCurrentPage(1);
    fetchInvoices();
  };


  // ১. ব্যাকএন্ড থেকে বিদ্যমান প্রোফাইল ডেটা লোড করা (GET /me)
      // import API from '../api'; // আপনার Axios/API ক্লায়েন্ট পাথ

  const [companyData, setCompanyData] = useState({
    name: "",
    legalName: "",
    industry: "",
    size: "",
    registrationNumber: "",
    taxId: "",
    email: "",
    phone: "",
    website: "",
    address: {
      line1: "",
      line2: "",
      city: "",
      state: "",
      postalCode: "",
      country: "Bangladesh",
    },
    currency: "BDT",
    timezone: "Asia/Dhaka",
    fiscalYearStartMonth: 1,
  });

  useEffect(() => {
    const fetchCompanyData = async () => {
      try {
        const response = await API.get("/company/me");
        if (response.data.success && response.data.data) {
          setCompanyData((prev) => ({ ...prev, ...response.data.data }));
  
          //console.log("Company data loaded:", response.data.data);
        }
      } catch (error) {
        console.error("Error loading company data", error);
      }
    };
    fetchCompanyData();
  }, []);

 // console.log("Company Data:", companyData); // ডিবাগিং এর জন্য লগ


  // প্রিন্ট ফাংশন: একটি নতুন উইন্ডো খুলবে এবং ইনভয়েসের HTML তৈরি করবে
  // const handlePrintInvoice = (inv) => {
  //   const printWindow = window.open('', '_blank');
  //   // console.log(inv)
    
  //   const clientName = inv.dealer ? inv.dealer.name : (inv.customerName || 'Walk-in Customer');
  //   const clientMobile = inv.dealer ? (inv.dealer.mobilePhoneNo || 'N/A') : (inv.customerMobile || 'N/A');
  //   const clientAddress = inv.dealer ? (inv.dealer.address || 'N/A') : 'Counter Sale';
    

  //   const itemRows = inv.items.map((item, idx) => `
  //     <tr style="border-bottom: 1px solid #f1f5f9; page-break-inside: avoid;">
  //       <td style="padding: 10px 8px; text-align: center; color: #64748b;">${idx + 1}</td>
  //       <td style="padding: 10px 8px; font-weight: 600; color: #1e293b;">${item.productName}</td>
  //       <td style="padding: 10px 8px; text-align: center; color: #334155;">${item.quantity}</td>
  //       <td style="padding: 10px 8px; text-align: right; color: #334155;">৳${Number(item.unitPrice).toLocaleString()}</td>
  //       <td style="padding: 10px 8px; text-align: right; font-weight: 600; color: #0f172a;">৳${Number(item.totalPrice).toLocaleString()}</td>
  //     </tr>
  //   `).join('');

  //   printWindow.document.write(`
  //     <html>
  //       <head>
  //         <title>Invoice - ${inv.invoiceNo}</title>
  //         <style>
  //           @import url('https://googleapis.com');
  //           @media print {
  //             body { margin: 0; padding: 10px; }
  //             .no-print { display: none; }
  //             /* 💡 সমাধান: এখানে ফিক্সড পজিশন পুরোপুরি রিমুভ করা হয়েছে এবং পেজ ব্রেক হ্যান্ডেল করা হয়েছে */
  //             .footer-sig { page-break-inside: avoid; }
  //           }
  //           body { font-family: 'Inter', sans-serif; color: #1e293b; margin: 30px; line-height: 1.5; background: #fff; }
  //           .invoice-card { max-width: 800px; margin: 0 auto; display: flex; flex-direction: column; min-height: 90vh; }
  //           .header { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 2px solid #e2e8f0; padding-bottom: 20px; }
  //           .logo-area { display: flex; align-items: center; gap: 12px; }
  //           .logo-placeholder { width: 45px; height: 45px; background: linear-gradient(135deg, #4f46e5, #3b82f6); border-radius: 10px; display: flex; align-items: center; justify-content: center; color: white; font-weight: bold; font-size: 20px; }
  //           .company-title { font-size: 22px; font-weight: 700; color: #0f172a; margin: 0; }
  //           .company-sub { margin: 4px 0 0 0; font-size: 12px; color: #64748b; font-weight: 500; }
  //           .invoice-meta { text-align: right; }
  //           .invoice-title { font-size: 24px; font-weight: 800; text-transform: uppercase; letter-spacing: 1px; color: #4f46e5; margin: 0 0 8px 0; }
  //           .meta-text { margin: 3px 0; font-size: 13px; color: #475569; }
  //           .meta-text b { color: #0f172a; }
  //           .details-section { display: flex; justify-content: space-between; margin-top: 25px; margin-bottom: 25px; gap: 20px; }
  //           .details-box { width: 48%; background: #f8fafc; padding: 15px; border-radius: 12px; border: 1px solid #f1f5f9; }
  //           .details-box h4 { margin: 0 0 8px 0; color: #4f46e5; font-size: 12px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.5px; }
  //           .details-box p { margin: 5px 0; font-size: 13px; color: #334155; }
  //           table { width: 100%; border-collapse: collapse; margin-top: 15px; font-size: 13px; }
  //           th { background-color: #f1f5f9; color: #475569; padding: 12px 8px; font-weight: 600; border-bottom: 2px solid #e2e8f0; text-transform: uppercase; font-size: 11px; letter-spacing: 0.5px; }
  //           .summary-wrapper { display: flex; justify-content: space-between; margin-top: 20px; gap: 30px; page-break-inside: avoid; }
  //           .terms-box { width: 55%; font-size: 11px; color: #64748b; line-height: 1.6; }
  //           .terms-box h5 { margin: 0 0 6px 0; color: #334155; font-size: 12px; font-weight: 600; }
  //           .terms-list { margin: 0; padding-left: 15px; }
  //           .summary-table { width: 40%; font-size: 13px; border-collapse: collapse; }
  //           .summary-table td { padding: 6px 8px; color: #475569; }
  //           .total-row { font-weight: 700; font-size: 14px; background-color: #f8fafc; border-top: 1px solid #e2e8f0; border-bottom: 1px solid #e2e8f0; }
  //           .total-row td { color: #0f172a !important; padding: 8px; }
            
  //           /* 💡 সিগনেচার এরিয়া সিএসএস আপডেট (মার্জিন ব্যবহার করে নিচে নামানো হয়েছে, ফিক্সড পজিশন বাতিল) */
  //           .footer-sig { display: flex; justify-content: space-between; margin-top: auto; padding-top: 60px; padding-bottom: 20px; }
  //           .sig-line { width: 140px; border-top: 1px dashed #cbd5e1; text-align: center; font-size: 12px; color: #475569; padding-top: 8px; font-weight: 500; }
  //         </style>
  //       </head>
  //       <body>
  //         <div class="invoice-card">
  //           <!-- কোম্পানি ও ইনভয়েস হেডার -->
  //           <div class="header">
  //             <div class="logo-area">
  //               <div class="logo-placeholder">SG</div>
                
  //               <div>
  //                 <h1 class="company-title">${companyData.name || "Company Name"}</h1>
  //                 <p style="margin:4px 0; font-size:12px; color:#64748b;">Partner Organization: Ampex Laboratories Ltd</p>
  //                 <p class="company-sub">${companyData.address.line1 || "Address"}, ${companyData.address.city || "City"}, ${companyData.address.country || "Country"} </br>
  //                                 Phone: ${companyData.phone || "Phone Number"}</br>
  //                                 Email: ${companyData.email || "Email Address"} </br> Website: ${companyData.website || "Website URL"}</p>
  //               </div>
  //             </div>
  //             <div class="invoice-meta">
  //               <h2 class="invoice-title">Invoice</h2>
  //               <p class="meta-text"><b>Invoice No:</b> ${inv.invoiceNo}</p>
  //               <p class="meta-text"><b>Date:</b> ${new Date(inv.createdAt).toLocaleDateString('en-BD', { dateStyle: 'medium' })}</p>
  //             </div>
  //           </div>

  //           <!-- কাস্টমার এবং পেমেন্ট ডিটেইলস -->
  //           <div class="details-section">
  //             <div class="details-box">
  //               <h4>Bill To / Customer Information</h4>
  //               <p><b>Client Name:</b> ${clientName}</p>
  //               <p><b>Mobile No:</b> ${clientMobile}</p>
  //               <p><b>Address:</b> ${clientAddress}</p>
  //               ${inv.dealer ? `<p style="margin-top: 8px;"><span style="background: #e0e7ff; color: #4338ca; padding: 2px 6px; border-radius: 4px; font-size: 11px; font-weight: 600;">Authorized Dealer</span></p>` : `<p style="margin-top: 8px;"><span style="background: #f1f5f9; color: #475569; padding: 2px 6px; border-radius: 4px; font-size: 11px; font-weight: 600;">Retail Customer</span></p>`}
  //             </div>
  //             <div class="details-box" style="background: #fafafa;">
  //               <h4>Payment Status & Method</h4>
  //               <p><b>Payment Method:</b> ${inv.paymentMethod}</p>
  //               <p><b>Payment Status:</b> <span style="font-weight: 700; color: ${inv.paymentStatus === 'Paid' ? '#16a34a' : inv.paymentStatus === 'Due' ? '#dc2626' : '#d97706'}">${inv.paymentStatus}</span></p>
  //               <p><b>Prepared By:</b> System Operator</p>
  //             </div>
  //           </div>

  //           <!-- প্রোডাক্ট টেবিল -->
  //           <table>
  //             <thead>
  //               <tr>
  //                 <th style="width: 6%; text-align: center;">SL</th>
  //                 <th style="text-align: left;">Product Description</th>
  //                 <th style="width: 10%; text-align: center;">Qty</th>
  //                 <th style="width: 18%; text-align: right;">Unit Price</th>
  //                 <th style="width: 20%; text-align: right;">Total Price</th>
  //               </tr>
  //             </thead>
  //             <tbody>
  //               ${itemRows}
  //             </tbody>
  //           </table>

  //           <!-- হিসাব-নিকাশ এবং শর্তাবলী সেকশন -->
  //           <div class="summary-wrapper">
  //             <div class="terms-box">
  //               <h5>Terms & Conditions:</h5>
  //               <ul class="terms-list">
  //                 <li>Goods once sold will not be taken back or exchanged.</li>
  //                 <li>Please check the products and cash before leaving the counter.</li>
  //                 <li>Any discrepancies must be reported within 24 hours of delivery.</li>
  //                 <li>This is a computer-generated invoice, no signature is required.</li>
  //               </ul>
  //             </div>
              
  //             <table class="summary-table">
  //               <tr>
  //                 <td>Sub Total:</td>
  //                 <td style="text-align: right; font-weight: 500;">৳${Number(inv.subTotal || 0).toLocaleString()}</td>
  //               </tr>
  //               <tr>
  //                 <td>Discount:</td>
  //                 <td style="text-align: right; color: #dc2626;">- ৳${Number(inv.discount || 0).toLocaleString()}</td>
  //               </tr>
  //               <tr>
  //                 <td>Tax / Vat:</td>
  //                 <td style="text-align: right; color: #16a34a;">+ ৳${Number(inv.tax || 0).toLocaleString()}</td>
  //               </tr>
  //               <tr class="total-row">
  //                 <td>Grand Total:</td>
  //                 <td style="text-align: right;">৳${Number(inv.grandTotal).toLocaleString()}</td>
  //               </tr>
  //               <tr>
  //                 <td style="color: #16a34a; font-weight: 600;">Paid Amount:</td>
  //                 <td style="text-align: right; color: #16a34a; font-weight: 600;">৳${Number(inv.paidAmount).toLocaleString()}</td>
  //               </tr>
  //               <tr style="border-top: 1px solid #e2e8f0;">
  //                 <td style="color: #dc2626; font-weight: 600;">Due Amount:</td>
  //                 <td style="text-align: right; color: #dc2626; font-weight: 600;">৳${Number(inv.dueAmount).toLocaleString()}</td>
  //               </tr>
  //             </table>
  //           </div>

  //           <!-- স্বাক্ষর সেকশন (এখন এটি সবসময় কন্টেন্টের নিচে থাকবে এবং একাধিক পেজ হলে ব্রেক হ্যান্ডেল করবে) -->
  //           <div class="footer-sig">
  //             <div class="sig-line">Customer's</div>
  //             <div class="sig-line">Created By</div>
  //             <div class="sig-line">Authorized By</div>
  //             <div class="sig-line">Delivered By</div>
  //           </div>
  //         </div>

  //         <script>
  //           window.onload = function() {
  //             window.print();
  //             window.onafterprint = function() { window.close(); };
  //           }
  //         </script>
  //       </body>
  //     </html>
  //   `);
  //   printWindow.document.close();
  // };

  // 
const handlePrintInvoice = (inv) => {
  const invoice = inv || {};
  const printWindow = window.open('', '_blank');
  if (!printWindow) {
    alert("প্লিজ আপনার ব্রাউজারের পপ-আপ ব্লকার অপশনটি এলাও করুন।");
    return;
  }

  const resolveAssetUrl = (url) => {
    if (!url) return "";
    return url.startsWith("http") || url.startsWith("data:")
      ? url
      : `${SERVER_URL}${url.startsWith("/") ? "" : "/"}${url}`;
  };

  // Company Profile + Sister Concern (Ampex Laboratories Ltd) Mapping
  const companyProfile = companyData || {};
  const sisterConcerns = Array.isArray(companyProfile.sisterConcerns)
    ? companyProfile.sisterConcerns
    : [];

  const selectedSisterId =
    invoice.sisterConcernId ||
    invoice.partnerOrg?._id ||
    invoice.selectedPartnerOrg?._id ||
    null;

  const activeSister =
    (selectedSisterId &&
      sisterConcerns.find((sc) => String(sc._id) === String(selectedSisterId))) ||
    invoice.partnerOrg ||
    invoice.selectedPartnerOrg ||
    sisterConcerns.find((sc) => !sc.isPrimary) ||
    sisterConcerns[0] ||
    null;

  const headerName = companyProfile.name || companyProfile.legalName || "SUCCESS Global BD";
  const headerEmail = companyProfile.email || "";
  const headerPhone = companyProfile.phone || "";
  const headerWebsite = companyProfile.website || "";
  const headerLogo = resolveAssetUrl(companyProfile.logoUrl || "");

  const addr = companyProfile.address || {};
  const formattedAddress = [
    addr.line1,
    addr.line2,
    addr.city,
    addr.postalCode,
    addr.country || "Bangladesh"
  ]
    .filter(Boolean)
    .join(", ");

  const sisterName = activeSister?.name || activeSister?.legalName || "Ampex Laboratories Ltd";
  const rawIndustry = activeSister?.industry || companyProfile.industry || "Manufacturing";
  const sisterIndustry = rawIndustry.replace(/Manufacturin$/i, "Manufacturing");
  const sisterPhone = activeSister?.phone || "";
  const sisterEmail = activeSister?.email || "";
  const sisterLogo = resolveAssetUrl(activeSister?.logoUrl || "");
  const sisterMonogram =
    sisterName
      .split(/\s+/)
      .slice(0, 2)
      .map((w) => w[0])
      .join("")
      .toUpperCase() || "AL";

  // Dealer / Customer তথ্য (শুধু প্রকৃত Dealer Code নেওয়া হবে)
  const dealerObj =
    typeof invoice.dealer === 'object' && invoice.dealer !== null && invoice.dealer.name
      ? invoice.dealer
      : null;

  const rawDealerCode =
    dealerObj?.code ||
    dealerObj?.dealerCode ||
    invoice.dealerId ||
    '';

  const adv = invoice.advanceAdjustment || {};
  const department = invoice.archivedSalesData?.employeeSnapshot?.department || '';

  const clientName =
    dealerObj?.name ||
    invoice.customerName ||
    adv.employeeName ||
    (invoice.dealer ? 'Authorized Dealer' : 'Walk-in Customer');

  const clientMobile =
    dealerObj?.mobilePhoneNo ||
    dealerObj?.mobile ||
    dealerObj?.phone ||
    invoice.customerMobile ||
    'N/A';

  const clientAddress =
    dealerObj?.address ||
    invoice.customerAddress ||
    (invoice.dealer ? 'Registered Dealer' : 'Counter Sale');

  const itemsList = Array.isArray(invoice.items) ? invoice.items : [];
  const itemRows = itemsList
    .map((item, idx) => {
      const pName = item.productName || item.name || item.productId?.name || 'Unknown Product';
      const qty = Number(item.quantity) || 0;
      const unitPrice = Number(item.unitPrice) || 0;
      const totalPrice = item.totalPrice !== undefined ? Number(item.totalPrice) : qty * unitPrice;

      return `
        <tr>
          <td style="text-align: center; color: #64748b;">${idx + 1}</td>
          <td style="font-weight: 600; color: #0f172a;">${pName}</td>
          <td style="text-align: center; color: #334155;">${qty}</td>
          <td style="text-align: right; color: #334155;">৳${unitPrice.toLocaleString()}</td>
          <td style="text-align: right; font-weight: 700; color: #0f172a;">৳${totalPrice.toLocaleString()}</td>
        </tr>
      `;
    })
    .join('');

  const finalInvoiceNo = invoice.invoiceNo || 'Draft';
  const formattedDate = invoice.createdAt
    ? new Date(invoice.createdAt).toLocaleDateString('en-BD', { dateStyle: 'medium' })
    : new Date().toLocaleDateString('en-BD', { dateStyle: 'medium' });

  const displayPaymentMethod = invoice.paymentMethod || 'Cash';
  const displayPaymentStatus = invoice.paymentStatus || 'Due';
  const displayAdjAmount = Number(adv.adjustedAmount || 0);

  const statusStyles =
    displayPaymentStatus === 'Paid'
      ? { color: '#15803d', bg: '#dcfce7', border: '#86efac' }
      : displayPaymentStatus === 'Due'
      ? { color: '#b91c1c', bg: '#fee2e2', border: '#fca5a5' }
      : { color: '#b45309', bg: '#fef3c7', border: '#fcd34d' };

  printWindow.document.write(`
    <html>
      <head>
        <title>Invoice - ${finalInvoiceNo}</title>
        <style>
          @media print {
            body { margin: 0; padding: 8px; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
            .no-print { display: none; }
            .footer-sig { page-break-inside: avoid; }
          }
          body { font-family: 'Inter', 'Segoe UI', Arial, sans-serif; color: #0f172a; margin: 20px; line-height: 1.45; background: #fff; }
          .invoice-card { max-width: 900px; margin: 0 auto; display: flex; flex-direction: column; min-height: 94vh; }

          .header-3col {
            display: grid;
            grid-template-columns: 1.35fr 0.85fr 1.35fr;
            align-items: stretch;
            background: linear-gradient(180deg, #f8fafc 0%, #ffffff 100%);
            border: 1px solid #cbd5e1;
            border-top: 4px solid #4f46e5;
            border-radius: 12px;
            overflow: hidden;
          }
          .header-left { display: flex; align-items: flex-start; gap: 10px; padding: 14px 16px; text-align: left; }
          .company-logo { width: 50px; height: 50px; object-fit: contain; border-radius: 8px; border: 1px solid #e2e8f0; background: #fff; padding: 3px; flex-shrink: 0; }
          .logo-placeholder { width: 50px; height: 50px; background: linear-gradient(135deg, #4f46e5, #3b82f6); border-radius: 10px; display: flex; align-items: center; justify-content: center; color: #fff; font-weight: 800; font-size: 19px; flex-shrink: 0; }
          .company-title { font-size: 16.5px; font-weight: 800; color: #0f172a; margin: 0; line-height: 1.2; }
          .meta-sub { margin: 2px 0 0; font-size: 10.5px; color: #475569; }

          .header-center {
            display: flex; flex-direction: column; justify-content: center; align-items: center;
            text-align: center; padding: 12px 10px; background: #eef2ff;
            border-left: 1px solid #c7d2fe; border-right: 1px solid #c7d2fe;
          }
          .invoice-pill { font-size: 18px; font-weight: 900; text-transform: uppercase; color: #4338ca; letter-spacing: 0.8px; margin: 0 0 6px; }
          .center-line { margin: 2px 0; font-size: 11px; color: #0f172a; }

          .header-right { display: flex; align-items: center; justify-content: flex-end; gap: 10px; padding: 14px 16px; text-align: right; }
          .partner-text { min-width: 0; }
          .partner-badge {
            display: inline-block; font-size: 9.5px; font-weight: 700; text-transform: uppercase;
            letter-spacing: 0.4px; color: #0f766e; background: #ccfbf1; border: 1px solid #99f6e4;
            padding: 1.5px 7px; border-radius: 999px; margin-bottom: 4px;
          }
          .partner-title { font-size: 15px; font-weight: 800; color: #0f172a; margin: 0; line-height: 1.2; }
          .partner-logo { width: 52px; height: 52px; object-fit: contain; border-radius: 10px; border: 1px solid #cbd5e1; background: #fff; padding: 3px; flex-shrink: 0; }
          .partner-monogram {
            width: 52px; height: 52px; border-radius: 10px;
            background: linear-gradient(135deg, #0f766e, #0d9488); color: #fff;
            font-weight: 900; font-size: 15px; display: flex; align-items: center; justify-content: center; flex-shrink: 0;
          }

          .details-section { display: grid; grid-template-columns: 1fr 1fr; margin-top: 18px; margin-bottom: 18px; gap: 16px; }
          .details-box { background: #f8fafc; padding: 13px 15px; border-radius: 10px; border: 1px solid #e2e8f0; }
          .details-box h4 { margin: 0 0 6px 0; color: #4338ca; font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.4px; }
          .details-box p { margin: 2.5px 0; font-size: 12px; color: #334155; }
          .role-badge { display: inline-block; margin-top: 6px; margin-right: 6px; padding: 2px 7px; border-radius: 5px; font-size: 10.5px; font-weight: 700; }
          .status-badge {
            display: inline-block; padding: 1px 8px; border-radius: 999px; font-weight: 700; font-size: 11px;
            color: ${statusStyles.color}; background: ${statusStyles.bg}; border: 1px solid ${statusStyles.border};
          }

          .adv-note {
            margin-top: 10px;
            padding: 8px 12px;
            border-radius: 8px;
            background: #eff6ff;
            border: 1px solid #bfdbfe;
            color: #1e3a8a;
            font-size: 11.5px;
          }

          table.items-table { width: 100%; border-collapse: collapse; margin-top: 4px; font-size: 12.5px; border: 1px solid #e2e8f0; border-radius: 8px; overflow: hidden; }
          table.items-table th { background-color: #0f172a; color: #f8fafc; padding: 10px 8px; font-weight: 600; text-transform: uppercase; font-size: 10.5px; }
          table.items-table td { padding: 9px 8px; border-bottom: 1px solid #e2e8f0; page-break-inside: avoid; }
          table.items-table tbody tr:nth-child(even) { background-color: #f8fafc; }

          .summary-wrapper { display: flex; justify-content: space-between; margin-top: 18px; gap: 24px; page-break-inside: avoid; }
          .terms-box { width: 54%; font-size: 11px; color: #475569; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 10px; padding: 12px 14px; align-self: flex-start; }
          .terms-box h5 { margin: 0 0 6px; font-size: 11.5px; color: #0f172a; text-transform: uppercase; }
          .terms-list { margin: 0; padding-left: 16px; }
          .terms-list li { margin: 3px 0; }

          .summary-table { width: 42%; font-size: 12.5px; border-collapse: collapse; border: 1px solid #e2e8f0; border-radius: 10px; overflow: hidden; }
          .summary-table td { padding: 6px 10px; color: #334155; border-bottom: 1px solid #f1f5f9; }
          .total-row { font-weight: 800; font-size: 14px; background-color: #eef2ff; color: #312e81; border-top: 1.5px solid #c7d2fe; border-bottom: 1.5px solid #c7d2fe; }

          .footer-sig { display: flex; justify-content: space-between; gap: 16px; margin-top: auto; padding-top: 56px; padding-bottom: 16px; }
          .sig-line { flex: 1; border-top: 1.5px solid #94a3b8; text-align: center; font-size: 11.5px; font-weight: 600; padding-top: 6px; color: #334155; }
        </style>
      </head>
      <body>
        <div class="invoice-card">
          <div class="header-3col">
            <div class="header-left">
              ${
                headerLogo
                  ? `<img src="${headerLogo}" alt="${headerName} Logo" class="company-logo" onerror="this.style.display='none';this.nextElementSibling.style.display='flex';" /><div class="logo-placeholder" style="display:none;">SG</div>`
                  : `<div class="logo-placeholder">SG</div>`
              }
              <div>
                <h1 class="company-title">${headerName}</h1>
                ${formattedAddress ? `<p class="meta-sub">${formattedAddress}</p>` : ''}
                <p class="meta-sub">${[headerPhone && `Ph: ${headerPhone}`, headerEmail].filter(Boolean).join(' | ')}</p>
                ${headerWebsite ? `<p class="meta-sub">${headerWebsite}</p>` : ''}
              </div>
            </div>

            <div class="header-center">
              <h2 class="invoice-pill">Invoice</h2>
              <p class="center-line"><b>No:</b> ${finalInvoiceNo}</p>
              <p class="center-line"><b>Date:</b> ${formattedDate}</p>
              <p class="center-line"><b>Method:</b> ${displayPaymentMethod}</p>
            </div>

            <div class="header-right">
              <div class="partner-text">
                <span class="partner-badge">${sisterIndustry}</span>
                <h3 class="partner-title">${sisterName}</h3>
                ${sisterPhone ? `<p class="meta-sub">Ph: ${sisterPhone}</p>` : ''}
                ${sisterEmail ? `<p class="meta-sub">${sisterEmail}</p>` : ''}
              </div>
              ${
                sisterLogo
                  ? `<img src="${sisterLogo}" alt="${sisterName} Logo" class="partner-logo" onerror="this.style.display='none';this.nextElementSibling.style.display='flex';" /><div class="partner-monogram" style="display:none;">${sisterMonogram}</div>`
                  : `<div class="partner-monogram">${sisterMonogram}</div>`
              }
            </div>
          </div>

          <div class="details-section">
            <div class="details-box">
              <h4>Bill To / Customer Information</h4>
              ${rawDealerCode ? `<p><b>Dealer Code:</b> ${String(rawDealerCode).toUpperCase()}</p>` : ''}
              <p><b>Client Name:</b> ${clientName}</p>
              <p><b>Mobile No:</b> ${clientMobile}</p>
              <p><b>Address:</b> ${clientAddress}</p>
              ${
                invoice.dealer
                  ? `<span class="role-badge" style="background:#e0e7ff;color:#4338ca;">Authorized Dealer</span>`
                  : `<span class="role-badge" style="background:#f1f5f9;color:#475569;">Retail Customer</span>`
              }
              ${department ? `<span class="role-badge" style="background:#ccfbf1;color:#0f766e;">Dept: ${department}</span>` : ''}
            </div>

            <div class="details-box">
              <h4>Payment Status & Method</h4>
              <p><b>Payment Method:</b> ${displayPaymentMethod}</p>
              <p><b>Payment Status:</b> <span class="status-badge">${displayPaymentStatus}</span></p>
              <p><b>Prepared By:</b> ${invoice.historyLog?.[0]?.updatedBy || 'System Operator'}</p>
            </div>
          </div>

          <table class="items-table">
            <thead>
              <tr>
                <th style="width: 6%; text-align: center;">SL</th>
                <th style="text-align: left;">Product Description</th>
                <th style="width: 10%; text-align: center;">Qty</th>
                <th style="width: 18%; text-align: right;">Unit Price</th>
                <th style="width: 20%; text-align: right;">Total Price</th>
              </tr>
            </thead>
            <tbody>
              ${itemRows}
            </tbody>
          </table>

          ${
            displayAdjAmount > 0
              ? `<div class="adv-note">
                  <b>Advance Adjustment:</b> Linked with Employee ID <b>${adv.employeeIdNo || 'N/A'}</b> (${adv.employeeName || 'N/A'}) for deduction of <b>৳${displayAdjAmount.toLocaleString()}</b>.
                </div>`
              : ''
          }

          <div class="summary-wrapper">
            <div class="terms-box">
              <h5>Terms & Conditions:</h5>
              <ul class="terms-list">
                <li>Goods once sold will not be taken back or exchanged.</li>
                <li>Please check the products and cash before leaving the counter.</li>
                <li>Any discrepancies must be reported within 24 hours of delivery.</li>
                <li>This is a computer-generated invoice, no signature is required.</li>
              </ul>
            </div>

            <table class="summary-table">
              <tr>
                <td>Sub Total:</td>
                <td style="text-align: right; font-weight: 500;">৳${Number(invoice.subTotal || 0).toLocaleString()}</td>
              </tr>
              <tr>
                <td>Discount:</td>
                <td style="text-align: right; color: #b91c1c;">- ৳${Number(invoice.discount || 0).toLocaleString()}</td>
              </tr>
              <tr>
                <td>Tax / Vat:</td>
                <td style="text-align: right; color: #15803d;">+ ৳${Number(invoice.tax || 0).toLocaleString()}</td>
              </tr>
              ${
                displayAdjAmount > 0
                  ? `<tr>
                      <td>Advance Adjusted:</td>
                      <td style="text-align: right; color: #0369a1;">- ৳${displayAdjAmount.toLocaleString()}</td>
                    </tr>`
                  : ''
              }
              <tr class="total-row">
                <td>Grand Total:</td>
                <td style="text-align: right;">৳${Number(invoice.grandTotal || 0).toLocaleString()}</td>
              </tr>
              <tr>
                <td style="color: #15803d; font-weight: 600;">Paid Amount:</td>
                <td style="text-align: right; color: #15803d; font-weight: 700;">৳${Number(invoice.paidAmount || 0).toLocaleString()}</td>
              </tr>
              <tr>
                <td style="color: #b91c1c; font-weight: 700;">Due Amount:</td>
                <td style="text-align: right; color: #b91c1c; font-weight: 800;">৳${Number(invoice.dueAmount || 0).toLocaleString()}</td>
              </tr>
            </table>
          </div>

          <div class="footer-sig">
            <div class="sig-line">Customer's</div>
            <div class="sig-line">Created By</div>
            <div class="sig-line">Authorized By</div>
            <div class="sig-line">Delivered By</div>
          </div>
        </div>

        <script>
          window.onload = function() {
            window.print();
            window.onafterprint = function() { window.close(); };
          }
        </script>
      </body>
    </html>
  `);
  printWindow.document.close();
};



  // 💡 চালান প্রিন্ট করার জন্য আলাদা ফাংশন (Rate/Price কলাম বাদ দিয়ে)
  // const handleFormPrintChallan = (inv) => {
  // const printWindow = window.open('', '_blank');

  // // ডিলার বা সাধারণ কাস্টমারের নাম, ফোন ও ঠিকানা আলাদা করা
  // const clientName = inv.dealer ? inv.dealer.name : (inv.customerName || 'Walk-in Customer');
  // const clientMobile = inv.dealer ? (inv.dealer.mobilePhoneNo || 'N/A') : (inv.customerMobile || 'N/A');
  // const clientAddress = inv.dealer ? (inv.dealer.address || 'N/A') : 'Counter Sale';

  // // প্রোডাক্ট আইটেম রো জেনারেশন (💡 এখানে রেট বা প্রাইসের কোনো কলাম থাকবে না)
  // const itemRows = inv.items.map((item, idx) => `
  //   <tr style="border-bottom: 1px solid #f1f5f9; page-break-inside: avoid;">
  //     <td style="padding: 12px 8px; text-align: center; color: #64748b; font-size: 14px;">${idx + 1}</td>
  //     <td style="padding: 12px 8px; font-weight: 600; color: #1e293b; font-size: 14px;">${item.productName}</td>
  //     <td style="padding: 12px 8px; text-align: center; font-weight: 700; color: #0f172a; font-size: 15px;">${item.quantity} Pcs</td>
  //   </tr>
  // `).join('');

  // // ইনভয়েস নম্বর নির্ধারণ
  // const finalInvoiceNo = inv.invoiceNo || 'Draft';

  // printWindow.document.write(`
  //   <html>
  //     <head>
  //       <title>Challan - ${finalInvoiceNo}</title>
  //       <style>
  //         @import url('https://googleapis.com');
  //         @media print { 
  //           body { margin: 0; padding: 10px; } 
  //           .footer-sig { page-break-inside: avoid } 
  //         }
  //         body { font-family: 'Inter', sans-serif; color: #1e293b; margin: 30px; line-height: 1.5; background: #fff; }
  //         .invoice-card { max-width: 800px; margin: 0 auto; display: flex; flex-direction: column; min-height: 90vh; }
  //         .header { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 2px solid #0284c7; padding-bottom: 20px; }
  //         .logo-area { display: flex; align-items: center; gap: 12px; }
  //         .logo-placeholder { width: 45px; height: 45px; background: linear-gradient(135deg, #0284c7, #0ea5e9); border-radius: 10px; display: flex; align-items: center; justify-content: center; color: white; font-weight: bold; font-size: 20px; }
  //         .company-title { font-size: 22px; font-weight: 700; color: #0f172a; margin: 0; }
  //         .company-sub { margin: 4px 0 0 0; font-size: 12px; color: #64748b; font-weight: 500; }
  //         .invoice-meta { text-align: right; }
  //         /* 💡 চালানের জন্য আকাশী/নীল থিম এবং ডেলিভারি চালান টাইটেল */
  //         .invoice-title { font-size: 24px; font-weight: 800; text-transform: uppercase; letter-spacing: 1px; color: #0284c7; margin: 0 0 8px 0; }
  //         .meta-text { margin: 3px 0; font-size: 13px; color: #475569; }
  //         .details-section { display: flex; justify-content: space-between; margin-top: 25px; margin-bottom: 25px; gap: 20px; }
  //         .details-box { width: 100%; background: #f8fafc; padding: 15px; border-radius: 12px; border: 1px solid #f1f5f9; }
  //         .details-box h4 { margin: 0 0 8px 0; color: #0284c7; font-size: 12px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.5px; }
  //         .details-box p { margin: 5px 0; font-size: 13px; color: #334155; }
  //         table { width: 100%; border-collapse: collapse; margin-top: 15px; }
  //         th { background-color: #f1f5f9; color: #475569; padding: 12px 8px; font-weight: 600; border-bottom: 2px solid #e2e8f0; text-transform: uppercase; font-size: 12px; }
  //         .notes-wrapper { margin-top: 30px; font-size: 12px; color: #64748b; line-height: 1.6; page-break-inside: avoid; }
  //         .footer-sig { display: flex; justify-content: space-between; margin-top: auto; padding-top: 60px; padding-bottom: 20px; }
  //         .sig-line { width: 140px; border-top: 1px dashed #cbd5e1; text-align: center; font-size: 12px; color: #475569; padding-top: 8px; }
  //       </style>
  //     </head>
  //     <body>
  //       <div class="invoice-card">
  //         <!-- হেডার সেকশন -->
  //         <div class="header">
  //           <div class="logo-area">
  //             <div class="logo-placeholder">SG</div>
  //             <div>
  //                 <h1 class="company-title">${companyData.name || "Company Name"}</h1>
  //                 <p style="margin:4px 0; font-size:12px; color:#64748b;">Partner Organization: Ampex Laboratories Ltd</p>
  //                 <p class="company-sub">${companyData.address.line1 || "Address"}, ${companyData.address.city || "City"}, ${companyData.address.country || "Country"} </br>
  //                   Phone: ${companyData.phone || "Phone Number"}</br>
  //                   Email: ${companyData.email || "Email Address"} </br> Website: ${companyData.website || "Website URL"}</p>
  //               </div>
  //           </div>
  //           <div class="invoice-meta">
  //             <h2 class="invoice-title">Delivery Challan</h2>
  //             <p class="meta-text"><b>Challan / Inv No:</b> ${finalInvoiceNo}</p>
  //             <p class="meta-text"><b>Delivery Date:</b> ${new Date().toLocaleDateString('en-BD', { dateStyle: 'medium' })}</p>
  //           </div>
  //         </div>

  //         <!-- ডেলিভারি ইনফো -->
  //         <div class="details-section">
  //           <div class="details-box">
  //             <h4>Delivery Location & Consignee</h4>
  //             <p><b>Customer Name:</b> ${clientName}</p>
  //             <p><b>Contact Number:</b> ${clientMobile}</p>
  //             <p><b>Shipping Address:</b> ${clientAddress}</p>
  //           </div>
  //         </div>

  //         <!-- প্রোডাক্ট মেটেরিয়াল লিস্ট টেবিল -->
  //         <table>
  //           <thead>
  //             <tr>
  //               <th style="width: 10%; text-align: center;">SL</th>
  //               <th style="text-align: left;">Product Description / Item Name</th>
  //               <th style="width: 25%; text-align: center;">Quantity (Qty)</th>
  //             </tr>
  //           </thead>
  //           <tbody>
  //             ${itemRows}
  //           </tbody>
  //         </table>

  //         <!-- চালান নোট -->
  //         <div class="notes-wrapper">
  //           <h5 style="margin: 0 0 6px 0; color: #334155; font-size: 13px; font-weight: 600;">Declaration & Notes:</h5>
  //           <ul style="margin: 0; padding-left: 15px;">
  //             <li>Please verify the quantity and condition of goods at the time of delivery.</li>
  //             <li>No claims will be accepted after the delivery challan has been signed and received.</li>
  //             <li>Received the above-mentioned materials in good condition.</li>
  //           </ul>
  //         </div>

  //         <!-- চালান স্বাক্ষর এরিয়া -->
  //         <div class="footer-sig">
  //           <div class="sig-line">Receiver's Signature</div>
  //           <div class="sig-line">Gate Keeper / Loader</div>
  //           <div class="sig-line">Authorized Authority</div>
  //         </div>
  //       </div>
  //       <script>
  //         window.onload = function() {
  //           window.print();
  //           window.onafterprint = function() { window.close(); };
  //         }
  //       </script>
  //     </body>
  //   </html>
  // `);
  // printWindow.document.close();
  // };

  // challan print
    const handleFormPrintChallan = (inv) => {
    const invoice = inv || {};
    const printWindow = window.open('', '_blank');
    if (!printWindow) {
      alert("প্লিজ আপনার ব্রাউজারের পপ-আপ ব্লকার অপশনটি এলাও করুন।");
      return;
    }

    const resolveAssetUrl = (url) => {
      if (!url) return "";
      return url.startsWith("http") || url.startsWith("data:")
        ? url
        : `${SERVER_URL}${url.startsWith("/") ? "" : "/"}${url}`;
    };

    // Company Profile + Sister Concern (Ampex Laboratories Ltd) Mapping
    const companyProfile = companyData || {};
    const sisterConcerns = Array.isArray(companyProfile.sisterConcerns)
      ? companyProfile.sisterConcerns
      : [];

    const selectedSisterId =
      invoice.sisterConcernId ||
      invoice.partnerOrg?._id ||
      invoice.selectedPartnerOrg?._id ||
      null;

    const activeSister =
      (selectedSisterId &&
        sisterConcerns.find((sc) => String(sc._id) === String(selectedSisterId))) ||
      invoice.partnerOrg ||
      invoice.selectedPartnerOrg ||
      sisterConcerns.find((sc) => !sc.isPrimary) ||
      sisterConcerns[0] ||
      null;

    const headerName = companyProfile.name || companyProfile.legalName || "SUCCESS Global BD";
    const headerEmail = companyProfile.email || "";
    const headerPhone = companyProfile.phone || "";
    const headerWebsite = companyProfile.website || "";
    const headerLogo = resolveAssetUrl(companyProfile.logoUrl || "");

    const addr = companyProfile.address || {};
    const formattedAddress = [
      addr.line1,
      addr.line2,
      addr.city,
      addr.postalCode,
      addr.country || "Bangladesh"
    ]
      .filter(Boolean)
      .join(", ");

    const sisterName = activeSister?.name || activeSister?.legalName || "Ampex Laboratories Ltd";
    const rawIndustry = activeSister?.industry || companyProfile.industry || "Manufacturing";
    const sisterIndustry = rawIndustry.replace(/Manufacturin$/i, "Manufacturing");
    const sisterPhone = activeSister?.phone || "";
    const sisterEmail = activeSister?.email || "";
    const sisterLogo = resolveAssetUrl(activeSister?.logoUrl || "");
    const sisterMonogram =
      sisterName
        .split(/\s+/)
        .slice(0, 2)
        .map((w) => w[0])
        .join("")
        .toUpperCase() || "AL";

    // ডিলার বা সাধারণ কাস্টমারের নাম, কোড, ফোন ও ঠিকানা আলাদা করা
    const dealerObj = typeof invoice.dealer === 'object' && invoice.dealer !== null ? invoice.dealer : null;
    const dealerCode = dealerObj?.code || dealerObj?.dealerCode || invoice.dealerCode || '';
    const clientName = dealerObj?.name || invoice.customerName || 'Walk-in Customer';
    const clientMobile = dealerObj?.mobilePhoneNo || dealerObj?.mobile || dealerObj?.phone || invoice.customerMobile || 'N/A';
    const clientAddress = dealerObj?.address || invoice.customerAddress || (dealerObj ? 'N/A' : 'Counter Sale');

    // প্রোডাক্ট আইটেম রো জেনারেশন (রেট বা প্রাইসের কোনো কলাম থাকবে না)
    const itemsList = Array.isArray(invoice.items) ? invoice.items : [];
    let totalQty = 0;

    const itemRows = itemsList
      .map((item, idx) => {
        const pName = item.productName || item.name || item.productId?.name || 'Unknown Product';
        const qty = Number(item.quantity) || 0;
        const unitLabel = item.unit || 'Pcs';
        totalQty += qty;

        return `
          <tr>
            <td style="text-align: center; color: #64748b;">${idx + 1}</td>
            <td style="font-weight: 600; color: #0f172a;">${pName}</td>
            <td style="text-align: center; font-weight: 700; color: #0369a1;">${qty} ${unitLabel}</td>
          </tr>
        `;
      })
      .join('');

    const finalInvoiceNo = invoice.invoiceNo || 'Draft';

    printWindow.document.write(`
      <html>
        <head>
          <title>Challan - ${finalInvoiceNo}</title>
          <style>
            @media print {
              body { margin: 0; padding: 8px; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
              .footer-sig { page-break-inside: avoid; }
            }
            body { font-family: 'Inter', 'Segoe UI', Arial, sans-serif; color: #0f172a; margin: 20px; line-height: 1.45; background: #fff; }
            .invoice-card { max-width: 900px; margin: 0 auto; display: flex; flex-direction: column; min-height: 94vh; }

            /* 🎯 ৩-ভাগের হেডার */
            .header-3col {
              display: grid;
              grid-template-columns: 1.35fr 0.85fr 1.35fr;
              align-items: stretch;
              background: linear-gradient(180deg, #f8fafc 0%, #ffffff 100%);
              border: 1px solid #cbd5e1;
              border-top: 4px solid #0284c7;
              border-radius: 12px;
              overflow: hidden;
            }
            .header-left { display: flex; align-items: flex-start; gap: 10px; padding: 14px 16px; text-align: left; }
            .company-logo { width: 50px; height: 50px; object-fit: contain; border-radius: 8px; border: 1px solid #e2e8f0; background: #fff; padding: 3px; flex-shrink: 0; }
            .logo-placeholder { width: 50px; height: 50px; background: linear-gradient(135deg, #0369a1, #0ea5e9); border-radius: 10px; display: flex; align-items: center; justify-content: center; color: #fff; font-weight: 800; font-size: 19px; flex-shrink: 0; }
            .company-title { font-size: 16.5px; font-weight: 800; color: #0f172a; margin: 0; line-height: 1.2; }
            .meta-sub { margin: 2px 0 0; font-size: 10.5px; color: #475569; }

            .header-center {
              display: flex; flex-direction: column; justify-content: center; align-items: center;
              text-align: center; padding: 12px 10px; background: #e0f2fe;
              border-left: 1px solid #bae6fd; border-right: 1px solid #bae6fd;
            }
            .challan-pill { font-size: 16px; font-weight: 900; text-transform: uppercase; color: #0369a1; letter-spacing: 0.6px; margin: 0 0 6px; }
            .center-line { margin: 2px 0; font-size: 11px; color: #0f172a; }

            .header-right { display: flex; align-items: center; justify-content: flex-end; gap: 10px; padding: 14px 16px; text-align: right; }
            .partner-text { min-width: 0; }
            .partner-badge {
              display: inline-block; font-size: 9.5px; font-weight: 700; text-transform: uppercase;
              letter-spacing: 0.4px; color: #0f766e; background: #ccfbf1; border: 1px solid #99f6e4;
              padding: 1.5px 7px; border-radius: 999px; margin-bottom: 4px;
            }
            .partner-title { font-size: 15px; font-weight: 800; color: #0f172a; margin: 0; line-height: 1.2; }
            .partner-logo { width: 52px; height: 52px; object-fit: contain; border-radius: 10px; border: 1px solid #cbd5e1; background: #fff; padding: 3px; flex-shrink: 0; }
            .partner-monogram {
              width: 52px; height: 52px; border-radius: 10px;
              background: linear-gradient(135deg, #0f766e, #0d9488); color: #fff;
              font-weight: 900; font-size: 15px; display: flex; align-items: center; justify-content: center; flex-shrink: 0;
            }

            .details-section { margin-top: 18px; margin-bottom: 18px; }
            .details-box { background: #f8fafc; padding: 14px 16px; border-radius: 10px; border: 1px solid #e2e8f0; }
            .details-box h4 { margin: 0 0 6px 0; color: #0369a1; font-size: 11.5px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.4px; }
            .details-box p { margin: 3px 0; font-size: 12.5px; color: #334155; }

            table.challan-table { width: 100%; border-collapse: collapse; margin-top: 4px; font-size: 13px; border: 1px solid #e2e8f0; border-radius: 8px; overflow: hidden; }
            table.challan-table th { background-color: #0f172a; color: #f8fafc; padding: 10px 8px; font-weight: 600; text-transform: uppercase; font-size: 11px; }
            table.challan-table td { padding: 10px 8px; border-bottom: 1px solid #e2e8f0; page-break-inside: avoid; }
            table.challan-table tbody tr:nth-child(even) { background-color: #f8fafc; }
            table.challan-table tfoot td { background-color: #e0f2fe; color: #0c4a6e; font-weight: 800; padding: 10px 8px; border-top: 1.5px solid #7dd3fc; }

            .notes-wrapper { margin-top: 22px; font-size: 11.5px; color: #475569; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 10px; padding: 12px 16px; page-break-inside: avoid; }
            .notes-wrapper h5 { margin: 0 0 6px 0; color: #0f172a; font-size: 12px; font-weight: 700; text-transform: uppercase; }
            .notes-wrapper ul { margin: 0; padding-left: 18px; }
            .notes-wrapper li { margin: 3px 0; }

            .footer-sig { display: flex; justify-content: space-between; gap: 20px; margin-top: auto; padding-top: 56px; padding-bottom: 16px; }
            .sig-line { flex: 1; border-top: 1.5px solid #94a3b8; text-align: center; font-size: 11.5px; font-weight: 600; padding-top: 6px; color: #334155; }
          </style>
        </head>
        <body>
          <div class="invoice-card">
            <div class="header-3col">
              <!-- ১. বাম ভাগ: Main Company -->
              <div class="header-left">
                ${
                  headerLogo
                    ? `<img src="${headerLogo}" alt="${headerName} Logo" class="company-logo" onerror="this.style.display='none';this.nextElementSibling.style.display='flex';" /><div class="logo-placeholder" style="display:none;">SG</div>`
                    : `<div class="logo-placeholder">SG</div>`
                }
                <div>
                  <h1 class="company-title">${headerName}</h1>
                  ${formattedAddress ? `<p class="meta-sub">${formattedAddress}</p>` : ''}
                  <p class="meta-sub">${[headerPhone && `Ph: ${headerPhone}`, headerEmail].filter(Boolean).join(' | ')}</p>
                  ${headerWebsite ? `<p class="meta-sub">${headerWebsite}</p>` : ''}
                </div>
              </div>

              <!-- ২. মাঝের ভাগ: Challan Meta -->
              <div class="header-center">
                <h2 class="challan-pill">Delivery Challan</h2>
                <p class="center-line"><b>No:</b> ${finalInvoiceNo}</p>
                <p class="center-line"><b>Date:</b> ${new Date().toLocaleDateString('en-BD', { dateStyle: 'medium' })}</p>
              </div>

              <!-- ৩. ডান ভাগ: Sister Concern (Ampex Laboratories Ltd) -->
              <div class="header-right">
                <div class="partner-text">
                  <span class="partner-badge">${sisterIndustry}</span>
                  <h3 class="partner-title">${sisterName}</h3>
                  ${sisterPhone ? `<p class="meta-sub">Ph: ${sisterPhone}</p>` : ''}
                  ${sisterEmail ? `<p class="meta-sub">${sisterEmail}</p>` : ''}
                </div>
                ${
                  sisterLogo
                    ? `<img src="${sisterLogo}" alt="${sisterName} Logo" class="partner-logo" onerror="this.style.display='none';this.nextElementSibling.style.display='flex';" /><div class="partner-monogram" style="display:none;">${sisterMonogram}</div>`
                    : `<div class="partner-monogram">${sisterMonogram}</div>`
                }
              </div>
            </div>

            <!-- ডেলিভারি ইনফো -->
            <div class="details-section">
              <div class="details-box">
                <h4>Delivery Location & Consignee</h4>
                ${dealerCode ? `<p><b>Dealer Code:</b> ${String(dealerCode).toUpperCase()}</p>` : ''}
                <p><b>Customer Name:</b> ${clientName}</p>
                <p><b>Contact Number:</b> ${clientMobile}</p>
                <p><b>Shipping Address:</b> ${clientAddress}</p>
              </div>
            </div>

            <!-- প্রোডাক্ট মেটেরিয়াল লিস্ট টেবিল -->
            <table class="challan-table">
              <thead>
                <tr>
                  <th style="width: 10%; text-align: center;">SL</th>
                  <th style="text-align: left;">Product Description / Item Name</th>
                  <th style="width: 24%; text-align: center;">Quantity (Qty)</th>
                </tr>
              </thead>
              <tbody>
                ${itemRows}
              </tbody>
              <tfoot>
                <tr>
                  <td colspan="2" style="text-align: right;">Total Quantity:</td>
                  <td style="text-align: center;">${totalQty.toLocaleString()} Pcs</td>
                </tr>
              </tfoot>
            </table>

            <!-- চালান নোট -->
            <div class="notes-wrapper">
              <h5>Declaration & Notes:</h5>
              <ul>
                <li>Please verify the quantity and condition of goods at the time of delivery.</li>
                <li>No claims will be accepted after the delivery challan has been signed and received.</li>
                <li>Received the above-mentioned materials in good condition.</li>
              </ul>
            </div>

            <!-- চালান স্বাক্ষর এরিয়া -->
            <div class="footer-sig">
              <div class="sig-line">Receiver's Signature</div>
              <div class="sig-line">Gate Keeper / Loader</div>
              <div class="sig-line">Authorized Authority</div>
            </div>
          </div>
          <script>
            window.onload = function() {
              window.print();
              window.onafterprint = function() { window.close(); };
            }
          </script>
        </body>
      </html>
    `);
    printWindow.document.close();
  };


  if (loading && invoices.length === 0) {
    return <div className="text-center py-12 text-gray-500 font-medium bg-gray-50 min-h-screen">Loading Invoices...</div>;
  }

  return (
    <div className="p-4 sm:p-6 max-w-7xl mx-auto space-y-6">
      
      {/* হেডার সেকশন */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white p-6 rounded-2xl shadow-xs border border-gray-100">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-gray-900">Invoice Management ({totalCount})</h2>
          <p className="text-xs sm:text-sm text-gray-500 mt-1">View, search, and manage all sales invoices.</p>
        </div>
        <button 
          onClick={() => navigate('/admin-panel/accounting/create-invoice')} 
          className="w-full sm:w-auto bg-indigo-600 hover:bg-indigo-700 text-white font-semibold px-5 py-2.5 rounded-xl shadow-md transition transform active:scale-95 flex items-center justify-center gap-2 text-sm"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4v16m8-8H4" /></svg>
          Create New Invoice
        </button>
      </div>

      {/* সার্চ এবং ফিল্টার বার */}
      <form onSubmit={handleSearchSubmit} className="grid grid-cols-1 sm:grid-cols-3 gap-4 bg-gray-50 p-4 rounded-xl border border-gray-200/60">
        <div className="relative sm:col-span-2">
          <input 
            type="text"
            placeholder="Search by Invoice No, Dealer, or Customer..."
            value={searchTerm}
            onChange={handleSearchChange} // ইনস্ট্যান্ট লাইভ সার্চ এবং পেজ রিসেট হ্যান্ডলার
            className="w-full pl-10 pr-4 py-2.5 bg-white border border-gray-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 text-black"
          />
          <svg className="w-4 h-4 text-gray-400 absolute left-3.5 top-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg>
        </div>
        <div>
          <select
            value={statusFilter}
            onChange={handleStatusChange} // লাইভ স্ট্যাটাস পরিবর্তন হ্যান্ডলার
            className="w-full bg-white border border-gray-300 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 font-medium text-gray-700"
          >
            <option value="All">All Status</option>
            <option value="Paid">Paid</option>
            <option value="Partially Paid">Partially Paid</option>
            <option value="Due">Due</option>
          </select>
        </div>
      </form>

      {/* 📱 মোবাইল ভিউ: কার্ড আকারে দেখাবে (sm:hidden) */}
      <div className="block sm:hidden space-y-4">
        {invoices.map((inv) => (
          <div key={inv._id} className="bg-white p-4 rounded-xl border border-gray-100 shadow-2xs space-y-3">
            <div className="flex justify-between items-center">
              <span className="text-sm font-bold text-gray-900">{inv.invoiceNo}</span>
              <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider
                ${inv.paymentStatus === 'Paid' ? 'bg-green-50 text-green-700 border border-green-200' : ''}
                ${inv.paymentStatus === 'Partially Paid' ? 'bg-amber-50 text-amber-700 border border-amber-200' : ''}
                ${inv.paymentStatus === 'Due' ? 'bg-red-50 text-red-700 border border-red-200' : ''}
              `}>
                {inv.paymentStatus || inv.status}
              </span>
            </div>

            <div className="text-xs text-gray-600 space-y-1">
              <p><span className="font-semibold text-gray-400">Client:</span> {inv.dealer ? inv.dealer.name : inv.customerName || 'Walk-in Customer'}</p>
              <p><span className="font-semibold text-gray-400">Date:</span> {new Date(inv.createdAt).toLocaleDateString('en-BD')}</p>
              <p><span className="font-semibold text-gray-400">Grand Total:</span> <span className="font-bold text-gray-900">৳{inv.grandTotal?.toLocaleString() || 0}</span></p>
              <p><span className="font-semibold text-gray-400">Due Amount:</span> <span className="font-bold text-rose-600">৳{inv.dueAmount?.toLocaleString() || 0}</span></p>
            </div>

            <div className="flex gap-2 pt-2 border-t border-gray-100">
              <button 
                onClick={() => navigate(`/admin-panel/accounting/update-invoice/${inv._id}`)} 
                className="flex-1 py-2 bg-gray-100 hover:bg-indigo-50 hover:text-indigo-600 text-gray-700 rounded-lg text-xs font-bold transition"
              >
                ✏️ Edit
              </button>

              <button 
                onClick={() => handlePrintInvoice(inv)}
                className="p-1.5 text-gray-500 hover:text-emerald-600 hover:bg-emerald-50 rounded-lg transition inline-flex items-center gap-1 text-xs font-bold"
                title="Print Invoice"
              >
                🖨️ Print
              </button>

              <button 
                onClick={() => handleFormPrintChallan(inv)}
                className="p-1.5 text-gray-500 hover:text-emerald-600 hover:bg-emerald-50 rounded-lg transition inline-flex items-center gap-1 text-xs font-bold"
                title="Print Challan"
              >
                🖨️ Challan
              </button>
            </div>
          </div>
        ))}
      </div>
      {/* 💻 ডেক্সটপ ভিউ: টেবিল আকারে দেখাবে (hidden sm:block) */}
      <div className="hidden sm:block bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-gray-50 text-gray-600 text-xs uppercase font-semibold tracking-wider border-b border-gray-100">
              <th className="py-4 px-5">Invoice No</th>
              <th className="py-4 px-5">Client / Buyer</th>
              <th className="py-4 px-5">Date</th>
              <th className="py-4 px-5">Grand Total</th>
              <th className="py-4 px-5">Paid</th>
              <th className="py-4 px-5">Due</th>
              <th className="py-4 px-5">Status</th>
              <th className="py-4 px-5 text-center">Actions</th>
            </tr>
          </thead>
          <tbody className="text-sm divide-y divide-gray-50 text-gray-700 font-medium">
            {invoices.map((inv) => (
              <tr key={inv._id} className="hover:bg-gray-50/50 transition-colors">
                <td className="py-4 px-5 text-indigo-600 font-bold">{inv.invoiceNo}</td>
                <td className="py-4 px-5">
                  <div className="text-gray-900 font-semibold">
                    {inv.dealer ? inv.dealer.name : inv.customerName || 'Walk-in Customer'}
                  </div>
                  <div className="text-3xs text-gray-400 font-normal">
                    {inv.dealer ? `Dealer ID: ${inv.dealer.dealerId}` : inv.customerMobile || 'No Mobile'}
                  </div>
                </td>
                <td className="py-4 px-5 text-gray-500 font-normal">
                  {new Date(inv.createdAt).toLocaleDateString('en-BD', { dateStyle: 'medium' })}
                </td>
                <td className="py-4 px-5 text-gray-950 font-bold">৳{inv.grandTotal?.toLocaleString() || 0}</td>
                <td className="py-4 px-5 text-emerald-600">৳{inv.paidAmount?.toLocaleString() || 0}</td>
                <td className="py-4 px-5 text-rose-600">৳{inv.dueAmount?.toLocaleString() || 0}</td>
                <td className="py-4 px-5">
                  <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border
                    ${inv.paymentStatus === 'Paid' ? 'bg-green-50 text-green-700 border-green-200' : ''}
                    ${inv.paymentStatus === 'Partially Paid' ? 'bg-amber-50 text-amber-700 border-amber-200' : ''}
                    ${inv.paymentStatus === 'Due' ? 'bg-red-50 text-red-700 border-red-200' : ''}
                  `}>
                    {inv.paymentStatus || inv.status}
                  </span>
                </td>
                <td className="py-4 px-5 text-center">
                  <button 
                    onClick={() => navigate(`/admin-panel/accounting/update-invoice/${inv._id}`)}
                    className="p-1.5 text-gray-500 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition inline-flex items-center gap-1 text-xs font-bold"
                    title="Edit Invoice"
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" /></svg>
                    Edit
                  </button>

                  {/* 💡 প্রিন্ট বাটন */}
                  <button 
                    onClick={() => handlePrintInvoice(inv)}
                    className="p-1.5 text-gray-500 hover:text-emerald-600 hover:bg-emerald-50 rounded-lg transition inline-flex items-center gap-1 text-xs font-bold"
                    title="Print Invoice"
                  >
                    🖨️ Print
                  </button>

                  <button 
                    onClick={() => handleFormPrintChallan(inv)}
                    className="p-1.5 text-gray-500 hover:text-emerald-600 hover:bg-emerald-50 rounded-lg transition inline-flex items-center gap-1 text-xs font-bold"
                    title="Print Challan"
                  >
                    🖨️ Challan
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* 📊 সুন্দর এবং আধুনিক পেজিনেশন প্যানেল */}
      {invoices.length > 0 && (
        <div className="p-4 bg-white border border-gray-100 rounded-2xl flex flex-col sm:flex-row justify-between items-center gap-4 shadow-sm">
          <span className="text-sm font-medium text-gray-500">
            Showing Page <span className="text-indigo-600 font-bold">{currentPage}</span> of <span className="font-bold text-gray-800">{totalPages}</span> ({totalCount} total invoices)
          </span>
          <div className="flex items-center space-x-2">
            <button 
              type="button"
              disabled={currentPage === 1}
              onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
              className="p-2 border border-gray-300 rounded-xl disabled:opacity-40 disabled:cursor-not-allowed bg-white text-gray-700 hover:bg-gray-100 transition shadow-xs"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            
            {[...Array(totalPages)].map((_, index) => {
              const pageNum = index + 1;
              if (pageNum === 1 || pageNum === totalPages || Math.abs(currentPage - pageNum) <= 1) {
                return (
                  <button
                    key={pageNum}
                    type="button"
                    onClick={() => setCurrentPage(pageNum)}
                    className={`px-3.5 py-1.5 text-sm font-semibold rounded-xl transition border ${
                      currentPage === pageNum 
                        ? 'bg-indigo-600 text-white border-indigo-600 shadow-sm' 
                        : 'bg-white text-gray-700 border-gray-300 hover:bg-gray-100'
                    }`}
                  >
                    {pageNum}
                  </button>
                );
              }
              if (pageNum === 2 || pageNum === totalPages - 1) {
                return <span key={pageNum} className="text-gray-400 px-1">...</span>;
              }
              return null;
            })}

            <button 
              type="button"
              disabled={currentPage === totalPages}
              onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
              className="p-2 border border-gray-300 rounded-xl disabled:opacity-40 disabled:cursor-not-allowed bg-white text-gray-700 hover:bg-gray-100 transition shadow-xs"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          </div>
        </div>
      )}

      {/* ডাটা না থাকলে ফাকা স্টেট */}
      {invoices.length === 0 && !loading && (
        <div className="text-center py-12 bg-white rounded-2xl border border-dashed border-gray-200 text-gray-400 font-medium text-sm flex flex-col items-center justify-center gap-2">
          <span className="text-2xl">🚫</span>
          <span>No invoices match your search/filter criteria.</span>
        </div>
      )}
    </div>
  );
}

export default InvoiceList;

      