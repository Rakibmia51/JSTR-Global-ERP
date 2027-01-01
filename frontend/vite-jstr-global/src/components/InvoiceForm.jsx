import { useEffect } from 'react';
import  { useState } from 'react';
import axios from 'axios';
import Select from 'react-select';
import { useParams, useNavigate } from 'react-router-dom';
import InvoiceHistoryTable from './InvoiceHistoryTable'; // পাথ ঠিক রাখুন
import API from '../api'; // আপনার Axios/API ক্লায়েন্ট পাথ


const InvoiceForm = () => {

  const { id } = useParams(); // URL থেকে আইডি নেওয়ার জন্য (যদি এডিট মোড হয়)
  const navigate = useNavigate();

  // 1. Core State Management
  const [isDealer, setIsDealer] = useState(false);
  const [products, setProducts] = useState([]); // ডাটাবেজ থেকে আসা সব প্রোডাক্ট
  
 // সাবমিট এবং লোডিং স্টেট
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const [dealerCode, setDealerCode] = useState(''); // Array to store fetched dealers from your API
  const [fetchedDealerName, setFetchedDealerName] = useState('');
  const [fetchedDealerPhone, setFetchedDealerPhone] = useState('');
  const [fetchedDealerAddress, setFetchedDealerAddress] = useState('');

   const [fetchedPaymentStatus, setFetchedPaymentStatus] = useState('');

  const [nextInvoiceNo, setNextInvoiceNo] = useState('Loading...');

   // NEW: State to store and show the last successfully saved invoice number inside the form
  const [lastSavedInvoiceNo, setLastSavedInvoiceNo] = useState('None');

  const SERVER_URL = import.meta.env.VITE_SERVER_URL || 'http://localhost:3000'; 


  // 2nd state variables for advance adjustment and reference tracking
// 🆕 [NEW STATES] এই লাইনগুলো আপনার ফাইলের উপরে useState গুলোর সাথে যুক্ত করুন

const [referenceIdNo, setReferenceIdNo] = useState('');
const [referenceName, setReferenceName] = useState(''); // এটিও যদি নিচে ব্যবহার করে থাকেন
const [adjustedAmount, setAdjustedAmount] = useState(0); // নতুন অ্যাডজাস্টেড অ্যামাউন্ট স্টেট



    // ১. পেজ লোড হওয়ার সাথে সাথে ডাটাবেজ থেকে প্রোডাক্ট লিস্ট নিয়ে আসা
    useEffect(() => {
      const loadProducts = async () => {
        try {
          const response = await fetch(`${SERVER_URL}/api/products`);
          const data = await response.json();
          if (data.success) {
            setProducts(data.data);
          }
        } catch (error) {
          console.error("Product load করতে সমস্যা হয়েছে:", error);
        }
      };
      loadProducts();
    }, []);

    // ২. react-select dropdown-এর ফরম্যাটে ডাটা সাজানো
    const productOptions = products.map(prod => ({
      value: prod._id, // MongoDB ObjectID
      label: `${prod.productCode} - ${prod.productName}`, // ড্রপডাউনে যা দেখাবে
      tp: prod.tp,
      mrp: prod.mrp
    }));
  

    // ১. প্রোডাক্ট সিলেক্ট করলে ওই নির্দিষ্ট লাইনের আইডি এবং দাম সেট করার জন্য
const handleProductSelect = (index, selectedOption) => {
  const updatedItems = [...formData.items];
  
  if (selectedOption) {
    updatedItems[index].productId = selectedOption.value; // আইডি সেভ হবে
    updatedItems[index].productName = selectedOption.label;
    
    // ডিলার নাকি কাস্টমার তার ওপর ভিত্তি করে দাম বসবে (isDealer স্টেট আপনার মেইন ফাইলে থাকলে)
    updatedItems[index].unitPrice = isDealer ? selectedOption.tp : selectedOption.mrp; 
  } else {
    updatedItems[index].productId = '';
    updatedItems[index].productName = '';
    updatedItems[index].unitPrice = 0;
  }
  
  setFormData({ ...formData, items: updatedItems });
};


// 2. ফর্ম ডাটা স্টেট
const [formData, setFormData] = useState({
  invoiceNo: '',
  dealer: '',
  customerName: '',
  customerMobile: '',
  items: [],
  discount: 0,
  tax: 0,
  grandTotal: 0,
  paidAmount: 0,
  paymentMethod: 'Cash',
  paymentStatus: 'Due', 
  createdBy: '',
  
  // 💡 [NEW] মাস শেষের হিসাবের জন্য অবজেক্ট ট্র্যাকিং স্টেট
  advanceAdjustment: {
    employeeIdNo: '',
    employeeName: '',
    adjustedAmount: 0,
    referenceIdNo: ''
  }
});


// 2nd যদি এডিট মোড হয় (URL-এ id থাকে), তবে ডাটাবেজ থেকে আগের ডাটা লোড করা
useEffect(() => {
  if (id) {
    const fetchInvoiceData = async () => {
      try {
        const response = await fetch(`${SERVER_URL}/api/invoices/${id}`);
        const result = await response.json();
        
        if (result.success && result.data) {
          const invoiceData = result.data;

          // মূল ফর্ম ডাটা সেট করা
          setFormData({
            invoiceNo: invoiceData.invoiceNo || '',
            dealer: invoiceData.dealer?._id || invoiceData.dealer || '', 
            customerName: invoiceData.customerName || '',
            customerMobile: invoiceData.customerMobile || '',

            // আইটেম লোড করার মেকানিজম (আপনার অরিজিনাল কোড)
            items: invoiceData.items ? invoiceData.items.map(item => ({
              productName: item.productName || item.product?.name || '', 
              productId: item.productName || item.productId || item.product?._id || item.product ||'', 
              quantity: Number(item.quantity) || 1,
              unitPrice: Number(item.unitPrice) || 0,
              totalPrice: Number(item.totalPrice) || 0
            })) : [],

            discount: invoiceData.discount || 0,
            tax: invoiceData.tax || 0,
            grandTotal: invoiceData.grandTotal || 0,
            paidAmount: invoiceData.paidAmount || 0,
            paymentMethod: invoiceData.paymentMethod || 'Cash',
            historyLog: invoiceData.historyLog || [],

            // 🆕 [NEW] ডাটাবেজ থেকে এডিট মোডে অ্যাডভান্স এবং রেফারেন্স ডাটা রিসিভ করা
            advanceAdjustment: {
              employeeIdNo: invoiceData.advanceAdjustment?.employeeIdNo || '',
              employeeName: invoiceData.advanceAdjustment?.employeeName || '',
              adjustedAmount: invoiceData.advanceAdjustment?.adjustedAmount || 0,
              referenceIdNo: invoiceData.advanceAdjustment?.referenceIdNo || ''
            }
          });

          // ডিলারের নাম এবং কোড স্টেট আলাদা করে সেট করা (আপনার অরিজিনাল কোড)
          if (invoiceData.dealer) {
            setIsDealer(true);
            setDealerCode(invoiceData.dealer.dealerId || ''); 
            setFetchedDealerName(invoiceData.dealer.name || '');
          }

          // 🆕 [NEW] লাইভ প্রিভিউ বক্সে নামগুলো সচল রাখার জন্য আপনার আগের গ্লোবাল স্টেটগুলো সিঙ্ক করা
          if (invoiceData.advanceAdjustment) {
            setAdvanceEmployeeIdNo && setAdvanceEmployeeIdNo(invoiceData.advanceAdjustment.employeeIdNo || '');
            setAdvanceEmployeeName && setAdvanceEmployeeName(invoiceData.advanceAdjustment.employeeName || '');
            setReferenceIdNo && setReferenceIdNo(invoiceData.advanceAdjustment.referenceIdNo || '');
            setReferenceName && setReferenceName(invoiceData.advanceAdjustment.referenceName || '');
            setAdjustedAmount && setAdjustedAmount(invoiceData.advanceAdjustment.adjustedAmount || 0);

            // রেফারেন্স আইডি দিয়ে যদি লাইভ নাম লোড করার আলাদা মেথড বা স্টেট থাকে, তবে এখানে তা কল হবে
            if (invoiceData.advanceAdjustment.referenceIdNo) {
              // উদাহরণস্বরূপ যদি রেফারেন্সের নাম ডাটাবেজে স্টোর না থাকে, তবে আইডি দিয়ে পুনরায় নাম লোড করা নিরাপদ:
              verifyIdAndGetName && verifyIdAndGetName(invoiceData.advanceAdjustment.referenceIdNo, 'REF');
            }
          }

        }
      } catch (error) {
        console.error("Error fetching invoice data:", error);
      }
    };
    fetchInvoiceData();
  }
}, [id]);


 // ইনপুট চেঞ্জ হ্যান্ডেলার
  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData({
      ...formData,
      [name]: value,
    });
  };




    // Fetch Next Expected Serial Number
  const fetchNextInvoiceNumber = async () => {
    try {
      const response = await fetch(`${SERVER_URL}/api/invoices/next-number`);
      const result = await response.json();
      if (result.success) {
        setNextInvoiceNo(result.nextInvoiceNo);
      }
    } catch (error) {
      console.error('Error fetching next invoice number:', error);
      setNextInvoiceNo('Error Loading');
    }
  };

  useEffect(() => {
    fetchNextInvoiceNumber();
  }, []);


// নতুন সংযোজন: ফর্ম একদম নতুন করে রিসেট করার ফাংশন (+ New Invoice Button)
  const handleNewInvoiceReset = () => {
    setDealerCode('');
    setFetchedDealerName('');
    setFormData({
      invoiceNo: '',
      dealer: '',
      customerName: '',
      customerMobile: '',
      items: [{ productName: '', quantity: 1, unitPrice: 0 }],
      discount: 0,
      tax: 0,
      paidAmount: 0,
      paymentMethod: 'Cash',
      createdBy: '65f8a123cd456ef789012345'
    });
    fetchNextInvoiceNumber();
     navigate('/admin-panel/accounting/create-invoice');  // রিসেট করার সময় ডাটাবেজ থেকে লেটেস্ট সিরিয়াল নম্বর আবার চেক করবে
  };

 // NEW: Automatic Real-time Dealer Search using useEffect
  // useEffect(() => {
  //   // If input has less than 3 characters, do not trigger API call
  //   if (dealerCode.trim().length < 3) {
  //     setFetchedDealerName('');
  //     setFormData(prev => ({ ...prev, dealer: '' }));
  //     return;
  //   }

  //   const fetchDealerAutomatically = async () => {
  //     try {
  //       const response = await fetch(`${SERVER_URL}/api/dealers/code/${dealerCode.trim()}`);
  //       const result = await response.json();

  //       if (result.success) {
  //         setFetchedDealerName(result.data.name);
  //         setFormData(prev => ({ ...prev, dealer: result.data._id })); // Link database _id
  //       } else {
  //         // Keep it clean if dealer is not found while typing
  //         setFetchedDealerName('Searching or Not Found...');
  //         setFormData(prev => ({ ...prev, dealer: '' }));
  //       }
  //     } catch (error) {
  //       console.error('Auto-fetch network error:', error);
  //     }
  //   };

  //   // Debounce/Timeout setup to optimize API calls while typing
  //   const delayDebounceFn = setTimeout(() => {
  //     fetchDealerAutomatically();
  //   }, 500); // 500ms delay after user stops typing

  //   return () => clearTimeout(delayDebounceFn);
  // }, [dealerCode]);

// NEW: Automatic Real-time Dealer Search using useEffect (Fixed for Phone & Address)
useEffect(() => {
  // যদি ইনপুট ৩ অক্ষরের কম হয়, তবে স্টেটগুলো ক্লিন করে দেবে
  if (dealerCode.trim().length < 3) {
    setFetchedDealerName('');
    setFetchedDealerPhone('');    // 💡 ফোন স্টেট রিসেট
    setFetchedDealerAddress('');  // 💡 ঠিকানা স্টেট রিসেট
    setFormData(prev => ({ ...prev, dealer: '' }));
    return;
  }

  const fetchDealerAutomatically = async () => {
    try {
      const response = await fetch(`${SERVER_URL}/api/dealers/code/${dealerCode.trim()}`);
      const result = await response.json();

      if (result.success && result.data) {

       // console.log("ডাটাবেজ থেকে আসা ডিলারের আসল ডাটা:", result.data);
        setIsDealer(true);
        setFetchedDealerName(result.data.name || 'Authorized Dealer');

        
        // 💡 ক্রিশিয়াল ফিক্স: ব্যাকএন্ডের সব সম্ভাব্য ফিল্ড নেম চেক করে ডাটা তুলে আনা
        const dealerPhone = result.data.mobilePhoneNo || result.data.mobile || result.data.phone || 'N/A';
        const dealerAddr = result.data.address || result.data.location || 'N/A';
        
        setFetchedDealerPhone(dealerPhone);
        setFetchedDealerAddress(dealerAddr);
        
        // MongoDB _id মূল ফর্ম পেলোডে লিংক করা হলো
        setFormData(prev => ({ ...prev, dealer: result.data._id })); 
      } else {
        setFetchedDealerName('Searching or Not Found...');
        setFetchedDealerPhone('');
        setFetchedDealerAddress('');
        setFormData(prev => ({ ...prev, dealer: '' }));
      }
    } catch (error) {
      console.error('Auto-fetch network error:', error);
    }
  };

  // টাইপ করার সময় বার বার API কল হওয়া কমাতে Debounce সেট করা হলো
  const delayDebounceFn = setTimeout(() => {
    fetchDealerAutomatically();
  }, 500); 

  return () => clearTimeout(delayDebounceFn);
}, [dealerCode, SERVER_URL]);



  // 2. Dynamic Product Row Handling
  const handleItemChange = (index, field, value) => {
    const updatedItems = [...formData.items];
    updatedItems[index][field] = field === 'productName' ? value : Number(value);
    setFormData({ ...formData, items: updatedItems });
  };

  const addItemRow = () => {
    setFormData({
      ...formData,
      items: [...formData.items, { productName: '', quantity: 1, unitPrice: 0 }]
    });
  };

  const removeItemRow = (index) => {
    if (formData.items.length > 1) {
      const updatedItems = formData.items.filter((_, i) => i !== index);
      setFormData({ ...formData, items: updatedItems });
    }
  };

  // 3. Live Calculations for Instant UI Feedback
  const subTotal = formData.items.reduce((sum, item) => sum + (item.quantity * item.unitPrice), 0);
  const grandTotal = (subTotal + Number(formData.tax)) - Number(formData.discount);
  const dueAmount = grandTotal - Number(formData.paidAmount || 0) - Number(formData.advanceAdjustment?.adjustedAmount || 0); // Adjusted for advance 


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


// 1. চালান প্রিন্ট করার জন্য ফাংশন (API সাবমিশনের পরে)
  // const handleFormPrintChallan = (savedInvoiceData) => {
  //   setTimeout(() => {
  //       const printWindow = window.open('', '_blank');
  //       if (!printWindow) {
  //         alert("প্লিজ আপনার ব্রাউজারের পপ-আপ ব্লকার অপশনটি এলাও করুন।");
  //         return;
  //       }
      
  //     // ডিলার বা সাধারণ কাস্টমারের নাম, ফোন ও ঠিকানা আলাদা করা
  //     const displayDealerCode = isDealer ? dealerCode : (formData.customerName || 'Walk-in Customer');
  //     const clientName = isDealer ? fetchedDealerName : (formData.customerName || 'Walk-in Customer');
  //     const clientMobile = isDealer ? fetchedDealerPhone : (formData.customerMobile || 'N/A');
  //     const clientAddress = isDealer ? fetchedDealerAddress : 'Counter Sale';

  //     // প্রোডাক্ট আইটেম রো জেনারেশন (💡 এখানে রেট বা প্রাইসের কোনো কলাম থাকবে না)
  //     const itemRows = formData.items.map((item, idx) => `
  //       <tr style="border-bottom: 1px solid #f1f5f9; page-break-inside: avoid;">
  //         <td style="padding: 12px 8px; text-align: center; color: #64748b; font-size: 14px;">${idx + 1}</td>
  //         <td style="padding: 12px 8px; font-weight: 600; color: #1e293b; font-size: 14px;">${item.productName}</td>
  //         <td style="padding: 12px 8px; text-align: center; font-weight: 700; color: #0f172a; font-size: 15px;">${item.quantity} Pcs</td>
  //       </tr>
  //     `).join('');

  //     // ইনভয়েস নম্বর নির্ধারণ
  //       const finalInvoiceNo = savedInvoiceData.invoiceNo || 
  //                             (formData.invoiceNo && formData.invoiceNo !== "" ? formData.invoiceNo : null) || 
  //                             lastSavedInvoiceNo ||
  //                             'INV-Draft';

  //     printWindow.document.write(`
  //       <html>
  //         <head>
  //           <title>Challan - ${finalInvoiceNo}</title>
  //           <style>
  //             @import url('https://googleapis.com');
  //             @media print { 
  //               body { margin: 0; padding: 10px; } 
  //               .footer-sig { page-break-inside: avoid } 
  //             }
  //             body { font-family: 'Inter', sans-serif; color: #1e293b; margin: 30px; line-height: 1.5; background: #fff; }
  //             .invoice-card { max-width: 800px; margin: 0 auto; display: flex; flex-direction: column; min-height: 90vh; }
  //             .header { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 2px solid #0284c7; padding-bottom: 20px; }
  //             .logo-area { display: flex; align-items: center; gap: 12px; }
  //             .logo-placeholder { width: 45px; height: 45px; background: linear-gradient(135deg, #0284c7, #0ea5e9); border-radius: 10px; display: flex; align-items: center; justify-content: center; color: white; font-weight: bold; font-size: 20px; }
  //             .company-title { font-size: 22px; font-weight: 700; color: #0f172a; margin: 0; }
  //             .company-sub { margin: 4px 0 0 0; font-size: 12px; color: #64748b; font-weight: 500; }
  //             .invoice-meta { text-align: right; }
  //             /* 💡 চালানের জন্য আকাশী/নীল থিম এবং ডেলিভারি চালান টাইটেল */
  //             .invoice-title { font-size: 24px; font-weight: 800; text-transform: uppercase; letter-spacing: 1px; color: #0284c7; margin: 0 0 8px 0; }
  //             .meta-text { margin: 3px 0; font-size: 13px; color: #475569; }
  //             .details-section { display: flex; justify-content: space-between; margin-top: 25px; margin-bottom: 25px; gap: 20px; }
  //             .details-box { width: 100%; background: #f8fafc; padding: 15px; border-radius: 12px; border: 1px solid #f1f5f9; }
  //             .details-box h4 { margin: 0 0 8px 0; color: #0284c7; font-size: 12px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.5px; }
  //             .details-box p { margin: 5px 0; font-size: 13px; color: #334155; }
  //             table { width: 100%; border-collapse: collapse; margin-top: 15px; }
  //             th { background-color: #f1f5f9; color: #475569; padding: 12px 8px; font-weight: 600; border-bottom: 2px solid #e2e8f0; text-transform: uppercase; font-size: 12px; }
  //             .notes-wrapper { margin-top: 30px; font-size: 12px; color: #64748b; line-height: 1.6; page-break-inside: avoid; }
  //             .footer-sig { display: flex; justify-content: space-between; margin-top: auto; padding-top: 60px; padding-bottom: 20px; }
  //             .sig-line { width: 140px; border-top: 1px dashed #cbd5e1; text-align: center; font-size: 12px; color: #475569; padding-top: 8px; }
  //           </style>
  //         </head>
  //         <body>
  //           <div class="invoice-card">
  //             <!-- হেডার সেকশন -->
  //             <div class="header">
  //               <div class="logo-area">
  //                 <div class="logo-placeholder">S</div>
  //                 <div>
  //                     <h1 class="company-title">${companyData.name || "Company Name"}</h1>
  //                     <p style="margin:4px 0; font-size:12px; color:#64748b;">Partner Organization: Ampex Laboratories Ltd</p>
  //                     <p class="company-sub">${companyData.address.line1 || "Company Address"}, ${companyData.address.city || "City"}, ${companyData.address.country || "Country"} <br /> Phone: ${companyData.phone || "N/A"}<br>Email: ${companyData.email || "N/A"} <br /> Web: ${companyData.website || "N/A"}</p>
  //                   </div>
  //               </div>
  //               <div class="invoice-meta">
  //                 <h2 class="invoice-title">Delivery Challan</h2>
  //                 <p class="meta-text"><b>Challan / Inv No:</b> ${finalInvoiceNo}</p>
  //                 <p class="meta-text"><b>Delivery Date:</b> ${new Date().toLocaleDateString('en-BD', { dateStyle: 'medium' })}</p>
  //               </div>
  //             </div>

  //             <!-- ডেলিভারি ইনফো -->
  //             <div class="details-section">
  //               <div class="details-box">
  //                 <h4>Delivery Location & Consignee</h4>
  //                 ${displayDealerCode !== 'Walk-in Customer' ? `<p><b>Dealer Code:</b> ${displayDealerCode.toUpperCase()}</p>` : ''}
  //                 <p><b>Customer Name:</b> ${clientName}</p>
  //                 <p><b>Contact Number:</b> ${clientMobile}</p>
  //                 <p><b>Shipping Address:</b> ${clientAddress}</p>
  //               </div>
  //             </div>

  //             <!-- প্রোডাক্ট মেটেরিয়াল লিস্ট টেবিল -->
  //             <table>
  //               <thead>
  //                 <tr>
  //                   <th style="width: 10%; text-align: center;">SL</th>
  //                   <th style="text-align: left;">Product Description / Item Name</th>
  //                   <th style="width: 25%; text-align: center;">Quantity (Qty)</th>
  //                 </tr>
  //               </thead>
  //               <tbody>
  //                 ${itemRows}
  //               </tbody>
  //             </table>

  //             <!-- চালান নোট -->
  //             <div class="notes-wrapper">
  //               <h5 style="margin: 0 0 6px 0; color: #334155; font-size: 13px; font-weight: 600;">Declaration & Notes:</h5>
  //               <ul style="margin: 0; padding-left: 15px;">
  //                 <li>Please verify the quantity and condition of goods at the time of delivery.</li>
  //                 <li>No claims will be accepted after the delivery challan has been signed and received.</li>
  //                 <li>Received the above-mentioned materials in good condition.</li>
  //               </ul>
  //             </div>

  //             <!-- চালান স্বাক্ষর এরিয়া -->
  //             <div class="footer-sig">
  //               <div class="sig-line">Receiver's Signature</div>
  //               <div class="sig-line">Gate Keeper / Loader</div>
  //               <div class="sig-line">Authorized Authority</div>
  //             </div>
  //           </div>
  //           <script>
  //             window.onload = function() {
  //               window.print();
  //               window.onafterprint = function() { window.close(); };
  //             }
  //           </script>
  //         </body>
  //       </html>
  //     `);
  //     printWindow.document.close();
  //     }, 0);
  //   };


  // 2 চালান প্রিন্ট করার জন্য ফাংশন (API সাবমিশনের পরে)
const handleFormPrintChallan = (savedInvoiceData) => {
  const data = savedInvoiceData || formData || {};

  setTimeout(() => {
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
      data.sisterConcernId ||
      data.partnerOrg?._id ||
      data.selectedPartnerOrg?._id ||
      null;

    const activeSister =
      (selectedSisterId &&
        sisterConcerns.find((sc) => String(sc._id) === String(selectedSisterId))) ||
      data.partnerOrg ||
      data.selectedPartnerOrg ||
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
    const rawIndustry = activeSister?.industry || companyProfile.industry || "Manufacture By";
    const sisterIndustry = rawIndustry.replace(/Manufacturin$/i, "Manufacture By");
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

    // ডিলার বা সাধারণ কাস্টমারের নাম, ফোন ও ঠিকানা আলাদা করা
    const checkIsDealer = isDealer || !!data.dealer;
    const displayDealerCode = checkIsDealer
      ? (dealerCode || data.dealer?.code || 'N/A')
      : 'Walk-in Customer';
    const clientName = checkIsDealer
      ? (fetchedDealerName || data.dealer?.name || (typeof data.dealer === 'object' ? data.dealer?.name : '') || 'Authorized Dealer')
      : (data.customerName || formData.customerName || 'Walk-in Customer');
    const clientMobile = checkIsDealer
      ? (fetchedDealerPhone || data.dealer?.mobilePhoneNo || data.dealer?.mobile || data.dealer?.phone || data.dealerMobile || 'N/A')
      : (data.customerMobile || formData.customerMobile || 'N/A');
    const clientAddress = checkIsDealer
      ? (fetchedDealerAddress || data.dealer?.address || data.dealerAddress || 'N/A')
      : (data.customerAddress || formData.customerAddress || 'Counter Sale');

    // ইনভয়েস নম্বর নির্ধারণ
    const finalInvoiceNo =
      data.invoiceNo ||
      (formData.invoiceNo && formData.invoiceNo !== "" ? formData.invoiceNo : null) ||
      lastSavedInvoiceNo ||
      'INV-Draft';

    // প্রোডাক্ট আইটেম রো জেনারেশন (রেট বা প্রাইসের কোনো কলাম নেই)
    const itemsList = data.items && data.items.length > 0 ? data.items : (formData.items || []);
    const itemRows = itemsList
      .map((item, idx) => {
        const pName = item.productName || item.name || (item.productId && item.productId.name) || 'Unknown Product';
        const qty = Number(item.quantity) || 0;
        const unitLabel = item.unit || 'Pcs';
        return `
          <tr>
            <td style="text-align: center; color: #64748b;">${idx + 1}</td>
            <td style="font-weight: 600; color: #0f172a;">${pName}</td>
            <td style="text-align: center; font-weight: 700; color: #0369a1;">${qty} ${unitLabel}</td>
          </tr>
        `;
      })
      .join('');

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
                    ? `<img src="${headerLogo}" alt="${headerName} Logo" class="company-logo" onerror="this.style.display='none';this.nextElementSibling.style.display='flex';" /><div class="logo-placeholder" style="display:none;">${headerName.charAt(0)}</div>`
                    : `<div class="logo-placeholder">${headerName.charAt(0)}</div>`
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
                ${displayDealerCode !== 'Walk-in Customer' ? `<p><b>Dealer Code:</b> ${displayDealerCode.toUpperCase()}</p>` : ''}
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
  }, 0);
};



// 2nd print function (without API submission) for testing and debugging
// const handleFormPrint = (passedData) => {
//       // 💡 ১. ডাটা অবজেক্ট তৈরি: passedData অথবা formData থেকে ব্যাকআপ নেওয়া
//       const data = passedData || formData || {}; 

//     setTimeout(() => {
//       const printWindow = window.open('', '_blank');
//       if (!printWindow) {
//         alert("প্লিজ আপনার ব্রাউজারের পপ-আপ ব্লকার অপশনটি এলাও করুন।");
//         return;
//       }
      
//       // 💡 আল্টিমেট ইনভয়েস নম্বর চেইন
//       const finalInvoiceNo = data.invoiceNo || 
//                             (formData.invoiceNo && formData.invoiceNo !== "" ? formData.invoiceNo : null) || 
//                             lastSavedInvoiceNo || 
//                             'INV-Draft';
      
//       // =========================================================================
//       // 🤝 ডাইনামিক কোম্পানি অথবা Partner Organization সিলেকশন লজিক
//       // =========================================================================
//       // যদি ইনভয়েস ডাটাতে নির্দিষ্ট partnerOrg সিলেক্ট করা থাকে, তবে তার তথ্য দেখাবে, অন্যথায় মেইন কোম্পানি দেখাবে।
//       const activeOrg = data.partnerOrg || data.selectedPartnerOrg || null;

//       const headerName = activeOrg?.name || companyData.name || "Company Name";
//       const headerLegalName = activeOrg?.legalName || companyData.legalName || "";
//       const headerEmail = activeOrg?.email || companyData.email || "Email Address";
//       const headerPhone = activeOrg?.phone || companyData.phone || "Phone Number";
//       const headerWebsite = activeOrg?.website || companyData.website || "Website URL";
      
//       // লোগো হ্যান্ডলিং (Partner Organization লোগো থাকলে সেটি, না থাকলে মেইন লোগো)
//       const rawLogoUrl = activeOrg?.logoUrl || companyData.logoUrl || "";
//       const headerLogo = rawLogoUrl ? (rawLogoUrl.startsWith("http") ? rawLogoUrl : `${SERVER_URL}${rawLogoUrl}`) : "";

//       // ঠিকানা হ্যান্ডলিং
//       const orgAddress = activeOrg?.address || companyData.address || {};
//       const formattedAddress = `${orgAddress.line1 || ""}, ${orgAddress.city || ""}, ${orgAddress.country || "Bangladesh"}`;

//       // 💡 ২. ডিলার ক্লায়েন্ট ইনফরমেশন ডাইনামিক ফিল্টারিং
//       const checkIsDealer = isDealer || !!data.dealer;
      
//       const displayDealerCode = checkIsDealer 
//         ? (dealerCode || data.dealer?.code || 'N/A') 
//         : 'Walk-in Customer';

//       const clientName = checkIsDealer 
//         ? (fetchedDealerName || data.dealer?.name || (typeof data.dealer === 'object' ? data.dealer?.name : '') || 'Authorized Dealer') 
//         : (data.customerName || formData.customerName || 'Walk-in Customer');

//       const clientMobile = checkIsDealer 
//         ? (fetchedDealerPhone || data.dealer?.mobilePhoneNo || data.dealer?.mobile || data.dealer?.phone || data.dealerMobile || 'N/A') 
//         : (data.customerMobile || formData.customerMobile || 'N/A');

//       const clientAddress = checkIsDealer 
//         ? (fetchedDealerAddress || data.dealer?.address || data.dealerAddress || 'N/A') 
//         : (data.customerAddress || formData.customerAddress || 'Counter Sale');

//       // 💡 ৩. আইটেম লিস্ট রেন্ডারিং
//       const itemsList = data.items && data.items.length > 0 ? data.items : (formData.items || []);
      
//       const itemRows = itemsList.map((item, idx) => {
//         const pName = item.productName || item.name || (item.productId && item.productId.name) || 'Unknown Product';
//         const qty = Number(item.quantity) || 0;
//         const price = Number(item.unitPrice) || 0;
//         const calculatedTotalPrice = item.totalPrice || (qty * price) || 0;
        
//         return `
//           <tr style="border-bottom: 1px solid #f1f5f9; page-break-inside: avoid;">
//             <td style="padding: 10px 8px; text-align: center; color: #64748b;">${idx + 1}</td>
//             <td style="padding: 10px 8px; font-weight: 600; color: #1e293b;">${pName}</td>
//             <td style="padding: 10px 8px; text-align: center; color: #334155;">${qty}</td>
//             <td style="padding: 10px 8px; text-align: right; color: #334155;">৳${price.toLocaleString()}</td>
//             <td style="padding: 10px 8px; text-align: right; font-weight: 600; color: #0f172a;">৳${calculatedTotalPrice.toLocaleString()}</td>
//           </tr>
//         `;
//       }).join('');

//       // =========================================================================
//       // 💡 4. Financial Data Calculations
//       // =========================================================================
//       const displaySubTotal = Number(data.subTotal || subTotal || 0);
//       const displayDiscount = Number(data.discount !== undefined ? data.discount : (formData.discount || 0));
//       const displayTax = Number(data.tax !== undefined ? data.tax : (formData.tax || 0));
      
//       const displayGrandTotal = displaySubTotal + displayTax - displayDiscount;
      
//       const displayPaidAmount = Number(data.paidAmount !== undefined ? data.paidAmount : (formData.paidAmount || 0));
//       const displayAdjAmount = Number(data.advanceAdjustment?.adjustedAmount || adjustedAmount || formData.advanceAdjustment?.adjustedAmount || 0);
      
//       const calculatedDue = displayGrandTotal - displayPaidAmount - displayAdjAmount;
//       const displayDueAmount = calculatedDue < 0 ? 0 : calculatedDue;
      
//       const displayPaymentMethod = data.paymentMethod || formData.paymentMethod || 'Cash';
      
//       let displayPaymentStatus = data.paymentStatus || formData.paymentStatus || 'Due';
//       if (displayDueAmount === 0 && displayGrandTotal > 0) {
//         displayPaymentStatus = 'Paid';
//       } else if (displayPaidAmount > 0 || displayAdjAmount > 0) {
//         displayPaymentStatus = 'Partial';
//       }
      
//       const statusColor = displayPaymentStatus.toLowerCase() === 'paid' ? '#16a34a' : displayPaymentStatus.toLowerCase() === 'due' ? '#dc2626' : '#d97706';

//       // 💡 ৫. HTML টেমপ্লেট রাইটিং (ডাইনামিক Partner Organization লোগো ও বিবরণসহ)
//       printWindow.document.write(`
//         <html>
//           <head>
//             <title>Invoice - ${data.invoiceNo || formData.invoiceNo || finalInvoiceNo || 'Draft'}</title>
//             <style>
//               @import url('https://googleapis.com');
//               @media print {
//                 body { margin: 0; padding: 10px; }
//                 .no-print { display: none; }
//                 .footer-sig { page-break-inside: avoid; }
//               }
//               body { font-family: 'Inter', sans-serif; color: #1e293b; margin: 30px; line-height: 1.5; background: #fff; }
//               .invoice-card { max-width: 800px; margin: 0 auto; display: flex; flex-direction: column; min-height: 92vh; }
//               .header { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 2px solid #e2e8f0; padding-bottom: 20px; }
//               .logo-area { display: flex; align-items: center; gap: 12px; }
//               .company-logo { width: 55px; height: 55px; object-fit: cover; border-radius: 8px; border: 1px solid #cbd5e1; }
//               .logo-placeholder { width: 45px; height: 45px; background: linear-gradient(135deg, #0284c7, #0ea5e9); border-radius: 10px; display: flex; align-items: center; justify-content: center; color: white; font-weight: bold; font-size: 20px; }
//               .company-title { font-size: 22px; font-weight: 700; color: #0f172a; margin: 0; }
//               .invoice-meta { text-align: right; }
//               .invoice-title { font-size: 24px; font-weight: 800; text-transform: uppercase; color: #0284c7; margin: 0; }
//               .details-section { display: flex; justify-content: space-between; margin-top: 25px; margin-bottom: 25px; gap: 20px; }
//               .details-box { width: 48%; background: #f8fafc; padding: 15px; border-radius: 12px; border: 1px solid #f1f5f9; }
//               .details-box h4 { margin: 0 0 8px 0; color: #0284c7; font-size: 12px; font-weight: 700; text-transform: uppercase; }
//               table { width: 100%; border-collapse: collapse; margin-top: 15px; font-size: 13px; }
//               th { background-color: #f1f5f9; color: #475569; padding: 12px 8px; font-weight: 600; text-transform: uppercase; font-size: 11px; }
//               .summary-wrapper { display: flex; justify-content: space-between; margin-top: 20px; gap: 30px; page-break-inside: avoid; }
//               .terms-box { width: 52%; font-size: 11px; color: #64748b; }
//               .summary-table { width: 45%; font-size: 13px; border-collapse: collapse; }
//               .summary-table td { padding: 6px 8px; color: #475569; }
//               .total-row { font-weight: 700; font-size: 14px; background-color: #f8fafc; border-top: 1px solid #e2e8f0; border-bottom: 1px solid #e2e8f0; }
//               .footer-sig { display: flex; justify-content: space-between; margin-top: auto; padding-top: 60px; }
//               .sig-line { width: 140px; border-top: 1px dashed #cbd5e1; text-align: center; font-size: 12px; padding-top: 8px; }
//             </style>
//           </head>
//           <body>
//             <div class="invoice-card">
//               <!-- হেডার সেকশন: ডাইনামিক Partner Organization লোগো এবং বিবরণ -->
//               <div class="header">
//                  <div class="logo-area">
//                   ${
//                     headerLogo 
//                       ? `<img src="${headerLogo}" alt="Logo" class="company-logo" />` 
//                       : `<div class="logo-placeholder">${headerName.charAt(0)}</div>`
//                   }
//                   <div>
//                     <h1 class="company-title">${headerName}</h1>
//                     <p style="margin:4px 0; font-size:12px; color:#64748b;">Partner Organization: Ampex Laboratories Ltd</p>
//                     <p style="margin:4px 0; font-size:12px; color:#64748b;">
//                       ${formattedAddress} <br/>
//                       Phone: ${headerPhone} | Email: ${headerEmail} <br/>
//                       Website: ${headerWebsite}
//                     </p>
//                   </div>
//                 </div>
//                 <div class="invoice-meta">
//                   <h2 class="invoice-title">Invoice</h2>
//                   <p style="margin:3px 0; font-size:13px;"><b>Invoice No:</b> ${data.invoiceNo || formData.invoiceNo || finalInvoiceNo ||'Draft'}</p>
//                   <p style="margin:3px 0; font-size:13px;"><b>Date:</b> ${new Date().toLocaleDateString('en-BD', { dateStyle: 'medium' })}</p>
//                 </div>
//               </div>

//               <!-- ক্লায়েন্ট ও পেমেন্ট ইনফো সেকশন -->
//               <div class="details-section">
//                 <div class="details-box">
//                   <h4>Bill To / Customer Information</h4>
//                   ${displayDealerCode !== 'Walk-in Customer' ? `<p><b>Dealer Code:</b> ${displayDealerCode.toUpperCase()}</p>` : ''}
//                   <p><b>Client Name:</b> ${clientName}</p>
//                   <p><b>Mobile No:</b> ${clientMobile}</p>
//                   <p><b>Address:</b> ${clientAddress}</p>
//                 </div>
                
//                 <div class="details-box" style="background: #fafafa;">
//                   <h4>Payment Status & Method</h4>
//                   <p><b>Payment Method:</b> ${displayPaymentMethod}</p>
//                   <p><b>Payment Status:</b> <span style="font-weight: 700; color: ${statusColor};">${displayPaymentStatus}</span></p>
//                   <p><b>Prepared By:</b> System Operator</p>
//                 </div>
//               </div>

//               <!-- প্রোডাক্ট আইটেম টেবিল -->
//               <table>
//                 <thead>
//                   <tr>
//                     <th style="width: 8%; text-align: center;">SL</th>
//                     <th style="text-align: left;">Product Name</th>
//                     <th style="width: 12%; text-align: center;">Qty</th>
//                     <th style="width: 18%; text-align: right;">Unit Price</th>
//                     <th style="width: 20%; text-align: right;">Total Price</th>
//                   </tr>
//                 </thead>
//                 <tbody>
//                   ${itemRows}
//                 </tbody>
//               </table>

//               <!-- ফাইনান্সিয়াল সামারি সেকশন -->
//               <div class="summary-wrapper">
//                 <div class="terms-box">
//                   <h5>Terms & Conditions:</h5>
//                   <p>1. Goods once sold will not be taken back.</p>
//                   <p>2. Warranty claims depend on manufacturer policy.</p>
//                 </div>
                
//                 <table class="summary-table">
//                   <tr>
//                     <td>Sub Total:</td>
//                     <td style="text-align: right;">৳${Number(displaySubTotal).toLocaleString()}</td>
//                   </tr>
//                   <tr>
//                     <td>Tax:</td>
//                     <td style="text-align: right;">৳${Number(displayTax).toLocaleString()}</td>
//                   </tr>
//                   <tr>
//                     <td>Discount:</td>
//                     <td style="text-align: right; color: #dc2626;">- ৳${Number(displayDiscount).toLocaleString()}</td>
//                   </tr>
                  
//                   ${Number(displayAdjAmount) > 0 ? `
//                   <tr>
//                     <td>Advance Adjusted:</td>
//                     <td style="text-align: right; color: #2563eb;">- ৳${Number(displayAdjAmount).toLocaleString()}</td>
//                   </tr>
//                   ` : ''}
                  
//                   <tr class="total-row">
//                     <td><b>Grand Total:</b></td>
//                     <td style="text-align: right;"><b>৳${Number(displayGrandTotal).toLocaleString()}</b></td>
//                   </tr>
//                   <tr>
//                     <td style="color: #16a34a;">Paid Amount:</td>
//                     <td style="text-align: right; font-weight: 600; color: #16a34a;">৳${Number(displayPaidAmount).toLocaleString()}</td>
//                   </tr>
//                   <tr style="border-top: 1px solid #e2e8f0;">
//                     <td style="color: #dc2626; font-weight: 600;">Due Amount:</td>
//                     <td style="text-align: right; font-weight: 700; color: #dc2626;">৳${Number(displayDueAmount > 0 ? displayDueAmount : 0).toLocaleString()}</td>
//                   </tr>
//                 </table>
//               </div>

//               <!-- সিগনেচার এরিয়া -->
//               <div class="footer-sig">
//                 <div class="sig-line">Customer Signature</div>
//                 <div class="sig-line">Prepared By</div>
//                 <div class="sig-line">Authorized Signatory</div>
//               </div>
//             </div>
            
//             <script>
//               window.onload = function() {
//                 window.print();
//                 window.onafterprint = function() { window.close(); };
//               }
//             </script>
//           </body>
//         </html>
//       `);
//       printWindow.document.close();
//     }, 0);  
//   }

// 3rd print function (without API submission) for testing and debugging
const handleFormPrint = (passedData) => {
  // 💡 ১. ডাটা অবজেক্ট তৈরি: passedData অথবা formData থেকে ব্যাকআপ নেওয়া
  const data = passedData || formData || {};

  setTimeout(() => {
    const printWindow = window.open('', '_blank');
    if (!printWindow) {
      alert("প্লিজ আপনার ব্রাউজারের পপ-আপ ব্লকার অপশনটি এলাও করুন।");
      return;
    }

    // 💡 আল্টিমেট ইনভয়েস নম্বর চেইন
    const finalInvoiceNo =
      data.invoiceNo ||
      (formData.invoiceNo && formData.invoiceNo !== "" ? formData.invoiceNo : null) ||
      lastSavedInvoiceNo ||
      'INV-Draft';

    // Helper: Relative URL হলে SERVER_URL জুড়ে দেওয়া
    const resolveAssetUrl = (url) => {
      if (!url) return "";
      return url.startsWith("http") || url.startsWith("data:")
        ? url
        : `${SERVER_URL}${url.startsWith("/") ? "" : "/"}${url}`;
    };

    // =========================================================================
    // 🤝 Company Profile + Sister Concern (Ampex Laboratories Ltd) Mapping
    // =========================================================================
    const companyProfile = companyData || {};
    const sisterConcerns = Array.isArray(companyProfile.sisterConcerns)
      ? companyProfile.sisterConcerns
      : [];

    const selectedSisterId =
      data.sisterConcernId ||
      data.partnerOrg?._id ||
      data.selectedPartnerOrg?._id ||
      null;

    const activeSister =
      (selectedSisterId &&
        sisterConcerns.find((sc) => String(sc._id) === String(selectedSisterId))) ||
      data.partnerOrg ||
      data.selectedPartnerOrg ||
      sisterConcerns.find((sc) => !sc.isPrimary) ||
      sisterConcerns[0] ||
      null;

    // বাম কলাম: Main Company (SUCCESS Global BD)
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

    // ডান কলাম: Sister Concern (Ampex Laboratories Ltd)
    const sisterName = activeSister?.name || activeSister?.legalName || "Ampex Laboratories Ltd";
    const sisterIndustry = activeSister?.industry || companyProfile.industry || "Manufacture By";
    const sisterPhone = activeSister?.phone || "";
    const sisterEmail = activeSister?.email || "";
    const sisterLogo = resolveAssetUrl(activeSister?.logoUrl || "");
    const sisterMonogram = sisterName
      .split(/\s+/)
      .slice(0, 2)
      .map((w) => w[0])
      .join("")
      .toUpperCase() || "AL";

    // 💡 ২. ডিলার ক্লায়েন্ট ইনফরমেশন ডাইনামিক ফিল্টারিং
    const checkIsDealer = isDealer || !!data.dealer;

    const displayDealerCode = checkIsDealer
      ? (dealerCode || data.dealer?.code || 'N/A')
      : 'Walk-in Customer';

    const clientName = checkIsDealer
      ? (fetchedDealerName || data.dealer?.name || (typeof data.dealer === 'object' ? data.dealer?.name : '') || 'Authorized Dealer')
      : (data.customerName || formData.customerName || 'Walk-in Customer');

    const clientMobile = checkIsDealer
      ? (fetchedDealerPhone || data.dealer?.mobilePhoneNo || data.dealer?.mobile || data.dealer?.phone || data.dealerMobile || 'N/A')
      : (data.customerMobile || formData.customerMobile || 'N/A');

    const clientAddress = checkIsDealer
      ? (fetchedDealerAddress || data.dealer?.address || data.dealerAddress || 'N/A')
      : (data.customerAddress || formData.customerAddress || 'Counter Sale');

    // 💡 ৩. আইটেম লিস্ট রেন্ডারিং
    const itemsList = data.items && data.items.length > 0 ? data.items : (formData.items || []);

    const itemRows = itemsList.map((item, idx) => {
      const pName = item.productName || item.name || (item.productId && item.productId.name) || 'Unknown Product';
      const qty = Number(item.quantity) || 0;
      const price = Number(item.unitPrice) || 0;
      const calculatedTotalPrice = item.totalPrice || (qty * price) || 0;

      return `
        <tr>
          <td style="text-align: center; color: #64748b;">${idx + 1}</td>
          <td style="font-weight: 600; color: #0f172a;">${pName}</td>
          <td style="text-align: center; color: #334155;">${qty}</td>
          <td style="text-align: right; color: #334155;">৳${price.toLocaleString()}</td>
          <td style="text-align: right; font-weight: 700; color: #0f172a;">৳${calculatedTotalPrice.toLocaleString()}</td>
        </tr>
      `;
    }).join('');

    // 💡 ৪. Financial Data Calculations
    const displaySubTotal = Number(data.subTotal || subTotal || 0);
    const displayDiscount = Number(data.discount !== undefined ? data.discount : (formData.discount || 0));
    const displayTax = Number(data.tax !== undefined ? data.tax : (formData.tax || 0));

    const displayGrandTotal = displaySubTotal + displayTax - displayDiscount;

    const displayPaidAmount = Number(data.paidAmount !== undefined ? data.paidAmount : (formData.paidAmount || 0));
    const displayAdjAmount = Number(data.advanceAdjustment?.adjustedAmount || adjustedAmount || formData.advanceAdjustment?.adjustedAmount || 0);

    const calculatedDue = displayGrandTotal - displayPaidAmount - displayAdjAmount;
    const displayDueAmount = calculatedDue < 0 ? 0 : calculatedDue;

    const displayPaymentMethod = data.paymentMethod || formData.paymentMethod || 'Cash';

    let displayPaymentStatus = data.paymentStatus || formData.paymentStatus || 'Due';
    if (displayDueAmount === 0 && displayGrandTotal > 0) {
      displayPaymentStatus = 'Paid';
    } else if (displayPaidAmount > 0 || displayAdjAmount > 0) {
      displayPaymentStatus = 'Partial';
    }

    const statusStyles =
      displayPaymentStatus.toLowerCase() === 'paid'
        ? { color: '#15803d', bg: '#dcfce7', border: '#86efac' }
        : displayPaymentStatus.toLowerCase() === 'due'
        ? { color: '#b91c1c', bg: '#fee2e2', border: '#fca5a5' }
        : { color: '#b45309', bg: '#fef3c7', border: '#fcd34d' };

    // 💡 ৫. HTML টেমপ্লেট রাইটিং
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
              text-align: center; padding: 12px 10px; background: #f1f5f9;
              border-left: 1px solid #cbd5e1; border-right: 1px solid #cbd5e1;
            }
            .invoice-pill { font-size: 18px; font-weight: 900; text-transform: uppercase; color: #0369a1; letter-spacing: 1px; margin: 0 0 6px; }
            .center-line { margin: 2px 0; font-size: 11px; color: #1e293b; }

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
            .details-box h4 { margin: 0 0 6px 0; color: #0369a1; font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.4px; }
            .details-box p { margin: 2.5px 0; font-size: 12px; color: #334155; }
            .status-badge {
              display: inline-block; padding: 1px 8px; border-radius: 999px; font-weight: 700; font-size: 11px;
              color: ${statusStyles.color}; background: ${statusStyles.bg}; border: 1px solid ${statusStyles.border};
            }

            table.items-table { width: 100%; border-collapse: collapse; margin-top: 4px; font-size: 12.5px; border: 1px solid #e2e8f0; border-radius: 8px; overflow: hidden; }
            table.items-table th { background-color: #0f172a; color: #f8fafc; padding: 10px 8px; font-weight: 600; text-transform: uppercase; font-size: 10.5px; }
            table.items-table td { padding: 9px 8px; border-bottom: 1px solid #e2e8f0; page-break-inside: avoid; }
            table.items-table tbody tr:nth-child(even) { background-color: #f8fafc; }

            .summary-wrapper { display: flex; justify-content: space-between; margin-top: 18px; gap: 24px; page-break-inside: avoid; }
            .terms-box { width: 52%; font-size: 11px; color: #475569; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 10px; padding: 12px 14px; align-self: flex-start; }
            .terms-box h5 { margin: 0 0 6px; font-size: 11.5px; color: #0f172a; text-transform: uppercase; }
            .terms-box p { margin: 3px 0; }

            .summary-table { width: 45%; font-size: 12.5px; border-collapse: collapse; border: 1px solid #e2e8f0; border-radius: 10px; overflow: hidden; }
            .summary-table td { padding: 6px 10px; color: #334155; border-bottom: 1px solid #f1f5f9; }
            .total-row { font-weight: 800; font-size: 14px; background-color: #e0f2fe; color: #0c4a6e; border-top: 1.5px solid #7dd3fc; border-bottom: 1.5px solid #7dd3fc; }

            .footer-sig { display: flex; justify-content: space-between; gap: 20px; margin-top: auto; padding-top: 56px; }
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
                    ? `<img src="${headerLogo}" alt="${headerName} Logo" class="company-logo" onerror="this.style.display='none';this.nextElementSibling.style.display='flex';" /><div class="logo-placeholder" style="display:none;">${headerName.charAt(0)}</div>`
                    : `<div class="logo-placeholder">${headerName.charAt(0)}</div>`
                }
                <div>
                  <h1 class="company-title">${headerName}</h1>
                  ${formattedAddress ? `<p class="meta-sub">${formattedAddress}</p>` : ''}
                  <p class="meta-sub">${[headerPhone && `Ph: ${headerPhone}`, headerEmail].filter(Boolean).join(' | ')}</p>
                  ${headerWebsite ? `<p class="meta-sub">${headerWebsite}</p>` : ''}
                </div>
              </div>

              <!-- ২. মাঝের ভাগ: Invoice Meta -->
              <div class="header-center">
                <h2 class="invoice-pill">Invoice</h2>
                <p class="center-line"><b>No:</b> ${finalInvoiceNo}</p>
                <p class="center-line"><b>Date:</b> ${new Date().toLocaleDateString('en-BD', { dateStyle: 'medium' })}</p>
                <p class="center-line"><b>Method:</b> ${displayPaymentMethod}</p>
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

            <div class="details-section">
              <div class="details-box">
                <h4>Bill To / Customer Information</h4>
                ${displayDealerCode !== 'Walk-in Customer' ? `<p><b>Dealer Code:</b> ${displayDealerCode.toUpperCase()}</p>` : ''}
                <p><b>Client Name:</b> ${clientName}</p>
                <p><b>Mobile No:</b> ${clientMobile}</p>
                <p><b>Address:</b> ${clientAddress}</p>
              </div>

              <div class="details-box">
                <h4>Payment Status & Method</h4>
                <p><b>Payment Method:</b> ${displayPaymentMethod}</p>
                <p><b>Payment Status:</b> <span class="status-badge">${displayPaymentStatus}</span></p>
                <p><b>Prepared By:</b> System Operator</p>
              </div>
            </div>

            <table class="items-table">
              <thead>
                <tr>
                  <th style="width: 7%; text-align: center;">SL</th>
                  <th style="text-align: left;">Product Name</th>
                  <th style="width: 11%; text-align: center;">Qty</th>
                  <th style="width: 16%; text-align: right;">Unit Price</th>
                  <th style="width: 18%; text-align: right;">Total Price</th>
                </tr>
              </thead>
              <tbody>
                ${itemRows}
              </tbody>
            </table>

            <div class="summary-wrapper">
              <div class="terms-box">
                <h5>Terms & Conditions:</h5>
                <p>1. Goods once sold will not be taken back.</p>
                <p>2. Warranty claims depend on manufacturer policy.</p>
              </div>

              <table class="summary-table">
                <tr>
                  <td>Sub Total:</td>
                  <td style="text-align: right;">৳${Number(displaySubTotal).toLocaleString()}</td>
                </tr>
                <tr>
                  <td>Tax:</td>
                  <td style="text-align: right;">৳${Number(displayTax).toLocaleString()}</td>
                </tr>
                <tr>
                  <td>Discount:</td>
                  <td style="text-align: right; color: #b91c1c;">- ৳${Number(displayDiscount).toLocaleString()}</td>
                </tr>
                ${Number(displayAdjAmount) > 0 ? `
                <tr>
                  <td>Advance Adjusted:</td>
                  <td style="text-align: right; color: #0369a1;">- ৳${Number(displayAdjAmount).toLocaleString()}</td>
                </tr>
                ` : ''}
                <tr class="total-row">
                  <td><b>Grand Total:</b></td>
                  <td style="text-align: right;"><b>৳${Number(displayGrandTotal).toLocaleString()}</b></td>
                </tr>
                <tr>
                  <td style="color: #15803d;">Paid Amount:</td>
                  <td style="text-align: right; font-weight: 700; color: #15803d;">৳${Number(displayPaidAmount).toLocaleString()}</td>
                </tr>
                <tr>
                  <td style="color: #b91c1c; font-weight: 700;">Due Amount:</td>
                  <td style="text-align: right; font-weight: 800; color: #b91c1c;">৳${Number(displayDueAmount > 0 ? displayDueAmount : 0).toLocaleString()}</td>
                </tr>
              </table>
            </div>

            <div class="footer-sig">
              <div class="sig-line">Customer Signature</div>
              <div class="sig-line">Prepared By</div>
              <div class="sig-line">Authorized Signatory</div>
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
  }, 0);
};








// 3rd. API Submission with enhanced data handling and print functionality
// const handleSubmit = async (e) => {
//     e.preventDefault();
//     setIsSubmitting(true);
  
//     // ১. প্রোডাক্টের মোট দাম ফ্রন্টএন্ডেই নাম্বার ফরম্যাটে নিশ্চিত করা
//     const parsedItems = formData.items.map(item => ({
//       productName: item.productName,
//       quantity: Number(item.quantity) || 1,
//       unitPrice: Number(item.unitPrice) || 0,
//       totalPrice: (Number(item.quantity) || 1) * (Number(item.unitPrice) || 0)
//     }));

//     // ২. হিসাব-নিকাশগুলো ফ্রন্টএন্ডেই ক্যালকুলেট করে নেওয়া (নিরাপত্তার জন্য)
//     const calculatedSubTotal = parsedItems.reduce((sum, item) => sum + item.totalPrice, 0);
//     const calculatedGrandTotal = (calculatedSubTotal + Number(formData.tax)) - Number(formData.discount);
//     const calculatedDueAmount = calculatedGrandTotal - Number(formData.paidAmount);
    
    
    
//     // 💡 ৩. মোড সিলেক্ট করা: URL-এ id থাকুক অথবা formData-তে _id থাকুক, ২ক্ষেত্রে এটি এডিট/আপডেট মোড
//     const isEditMode = !!id || !!formData._id;
//     const finalId = id || formData._id; // আপডেটের জন্য নির্দিষ্ট আইডি


//     // ৩. ফাইনাল পেলোড তৈরি (এমপ্লয়ি অ্যাডভান্স ও রেফারেন্স ডাটা সহ)
//     const payload = {
//       ...(isEditMode && { invoiceNo: formData.invoiceNo }),
//       dealer: isDealer && formData.dealer ? formData.dealer : null, 
//       customerName: isDealer ? null : (formData.customerName || null),
//       customerMobile: isDealer ? null : (formData.customerMobile || null),
//       items: parsedItems,
//       subTotal: calculatedSubTotal,
//       discount: Number(formData.discount) || 0,
//       tax: Number(formData.tax) || 0,
//       grandTotal: calculatedGrandTotal,
//       paidAmount: Number(formData.paidAmount) || 0,
//       dueAmount: calculatedDueAmount < 0 ? 0 : calculatedDueAmount,
//       paymentMethod: formData.paymentMethod,
//       createdBy: "65f8a123cd456ef789012345", // আপনার Auth অনুযায়ী ডাইনামিক করতে পারেন
      
//       // 🆕 [FIXED]: এখানে invoiceData এর বদলে ওল্ড ডাটা রিড করতে formData ডিক্লেয়ার করা হয়েছে
//       advanceAdjustment: {
//         employeeIdNo: advanceEmployeeIdNo ? advanceEmployeeIdNo.trim().toUpperCase() : null,
//         employeeName: advanceEmployeeName || null,
//         adjustedAmount: Number(formData.advanceAdjustment?.adjustedAmount) || 0, // 💡 ফিক্সড লাইন
//         referenceIdNo: referenceIdNo ? referenceIdNo.trim().toUpperCase() : null
//       }
//     };

//     try {
//       const url = isEditMode 
//         ? `${SERVER_URL}/api/invoices/${finalId}` 
//         : `${SERVER_URL}/api/invoices`;
      
//       const method = isEditMode ? 'PUT' : 'POST';

//       const response = await fetch(url, {
//         method: method,
//         headers: { 'Content-Type': 'application/json' },
//         body: JSON.stringify(payload)
//       });
      
//       const result = await response.json();
      
//       if (result.success) {
//         if (isEditMode) {
//           alert('Invoice updated successfully!');
          
//           // 💡 এডিট মোডেও যেন রিফ্রেশ ছাড়া সব ডাটা সহ প্রিন্ট হয়
//           const updatedInvoice = { ...result.data };
//           if (isDealer) {
//             updatedInvoice.dealer = {
//               _id: formData.dealer,
//               name: fetchedDealerName,
//               mobilePhoneNo: fetchedDealerPhone,
//               mobile: fetchedDealerPhone,
//               address: fetchedDealerAddress
//             };
//           } else {
//             updatedInvoice.customerName = formData.customerName;
//             updatedInvoice.customerMobile = formData.customerMobile;
//             updatedInvoice.customerAddress = formData.customerAddress;
//           }
//           // handleFormPrint(updatedInvoice);

//         } else {
//           alert(`Invoice created successfully! Invoice No: ${result.data.invoiceNo}`);
//           setLastSavedInvoiceNo(result.data.invoiceNo);
//           fetchNextInvoiceNumber(); 

//           // 💡 মঙ্গোডিবি থেকে আসা তাজা ডাটা একটি ভেরিয়েবলে নেওয়া হলো
//           const savedInvoice = { ...result.data }; 

//           // 💡 ম্যাজিক পার্ট: ব্যাকএন্ড অবজেক্টে পপুলেট না থাকা ডিলারের মোবাইল ও অ্যাড্রেস ফ্রন্টএন্ড স্টেট থেকে ইনজেক্ট করা
//           if (isDealer) {
//             savedInvoice.dealer = {
//               _id: formData.dealer,
//               name: fetchedDealerName,
//               mobilePhoneNo: fetchedDealerPhone,
//               mobile: fetchedDealerPhone,
//               address: fetchedDealerAddress
//             };
//           } else {
//             // কাস্টমার মোড হলে ইনপুট ফর্মের ডাটা ব্যাকআপ হিসেবে সেট করা
//             savedInvoice.customerName = formData.customerName;
//             savedInvoice.customerMobile = formData.customerMobile;
//             savedInvoice.customerAddress = formData.customerAddress;
//           }

//           // 🆕 নতুন ইনভয়েস সফলভাবে সেভ হবার পর এমপ্লয়ি ও রেফারেন্স ইনপুট স্টেটগুলো খালি করা
//           // setAdvanceEmployeeIdNo('');
//           // setAdvanceEmployeeName('');
//           // setReferenceIdNo('');
//           // setReferenceName && setReferenceName(''); 

          

//           // 💡 এবার প্রিন্ট ফাংশনে এই কমপ্লিট ডাটা অবজেক্টটি পাস করে দেওয়া হলো
//           // handleFormPrint(savedInvoice); 
//         }
        
//       } else {
//         alert(`Error: ${result.message}`);
//       }
//     } catch (error) {
//       console.error('Error submitting invoice:', error);
//       alert('Unable to connect to the server.');
//     } finally {
//       setIsSubmitting(false);
//     }
// };

// 4th. API Submission with enhanced data handling and print functionality
const handleSubmit = async (e) => {
  e.preventDefault();
  setIsSubmitting(true);

  // 💡 ১. প্রোডাক্ট লাইনের কোয়ান্টিটি এবং রেট একদম নাম্বার ফরম্যাটে নিশ্চিত করা
  const parsedItems = formData.items.map(item => {
    const qty = Number(item.quantity) || 0;
    const price = Number(item.unitPrice) || 0;
    return {
      productId: item.productId || null,
      productName: item.productName || 'Unknown Product',
      quantity: qty,
      unitPrice: price,
      totalPrice: qty * price
    };
  });

  // 💡 ২. ফ্রন্টএন্ডেই কঠোরভাবে গাণিতিক হিসাব সম্পন্ন করা
  const calculatedSubTotal = parsedItems.reduce((sum, item) => sum + item.totalPrice, 0);
  const calculatedGrandTotal = (calculatedSubTotal + Number(formData.tax || 0)) - Number(formData.discount || 0);
  
  // অ্যাডভান্স এবং পেইড অ্যামাউন্ট সেফলি রিড করা (স্ট্রিং থেকে নাম্বারে কনভার্ট)
  const currentAdjustedAmount = Number(adjustedAmount || formData.advanceAdjustment?.adjustedAmount || 0);
  const strictPaidAmount = Number(formData.paidAmount || 0);

  // 💡 ৩. ফাইনাল ব্যালেন্স সমীকরণ (গ্র্যান্ড টোটাল - পেইড অ্যামাউন্ট - অ্যাডভান্স)
  const totalDeductions = strictPaidAmount + currentAdjustedAmount;
  const rawDueAmount = calculatedGrandTotal - totalDeductions;
  const finalDue = rawDueAmount < 0 ? 0 : rawDueAmount;

  // পেমেন্ট স্ট্যাটাস অটোমেটিক নির্ধারণ
  let computedStatus = 'Due';
  if (finalDue === 0 && calculatedGrandTotal > 0) {
    computedStatus = 'Paid';
  } else if (strictPaidAmount > 0 || currentAdjustedAmount > 0) {
    computedStatus = 'Partial';
  }

  const isEditMode = !!id || !!formData._id;
  const finalId = id || formData._id;

  // 💡 ৪. ডাটাবেজের জন্য পরিশোধিত ও সম্পূর্ণ ক্লিন পেলোড তৈরি
  const payload = {
    ...(isEditMode && { invoiceNo: formData.invoiceNo }),
    dealer: isDealer && formData.dealer ? formData.dealer : null, 
    customerName: isDealer ? null : (formData.customerName || 'Walk-in Customer'),
    customerMobile: isDealer ? null : (formData.customerMobile || null),
    items: parsedItems,
    subTotal: calculatedSubTotal,
    discount: Number(formData.discount) || 0,
    tax: Number(formData.tax) || 0,
    grandTotal: calculatedGrandTotal,
    paidAmount: strictPaidAmount, // এখন নিখুঁতভাবে নাম্বার হিসেবে যাবে
    dueAmount: finalDue,
    paymentMethod: formData.paymentMethod || 'Cash',
    paymentStatus: computedStatus,
    createdBy: formData.createdBy || "65f8a123cd456ef789012345", 
    
    advanceAdjustment: {
      employeeIdNo: referenceIdNo ? referenceIdNo.trim().toUpperCase() : (formData.advanceAdjustment?.employeeIdNo || null),
      employeeName: advanceEmployeeName || formData.advanceAdjustment?.employeeName || 'System Verified Employee', // ক্লিন নাম
      adjustedAmount: currentAdjustedAmount, 
      referenceIdNo: referenceIdNo ? referenceIdNo.trim().toUpperCase() : (formData.advanceAdjustment?.referenceIdNo || null)
    }
  };

  // console.log("সংশোধিত সাবমিশন পেলোড:", payload);

  // এখানে আপনার পূর্বের fetch / axios রিকোয়েস্ট রান হবে...
  try {
    const url = isEditMode ? `${SERVER_URL}/api/invoices/${finalId}` : `${SERVER_URL}/api/invoices`;
    const response = await fetch(url, {
      method: isEditMode ? 'PUT' : 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    const result = await response.json();
    
     const printedPayload = { 
          ...result.data, // এর ভেতরে ডাটাবেজ থেকে তৈরি হওয়া আসল invoiceNo থাকবে
          subTotal: calculatedSubTotal,
          grandTotal: calculatedGrandTotal,
          dueAmount: finalDue,
          discount: Number(formData.discount) || 0,
          tax: Number(formData.tax) || 0,
          paidAmount: Number(formData.paidAmount) || 0,
          paymentMethod: formData.paymentMethod,
          paymentStatus: computedStatus,
          items: parsedItems 
        }; 

        // ডিলারের মোবাইল ও ঠিকানা N/A আসা ঠেকাতে লোকাল প্রোফাইল ইনজেক্ট
        if (isDealer || formData.dealer) {
          printedPayload.dealer = {
            _id: formData.dealer,
            name: fetchedDealerName || 'Authorized Dealer',
            mobilePhoneNo: fetchedDealerPhone,
            mobile: fetchedDealerPhone,
            phone: fetchedDealerPhone,
            address: fetchedDealerAddress
          };
        } else {
          printedPayload.customerName = formData.customerName;
          printedPayload.customerMobile = formData.customerMobile;
          printedPayload.customerAddress = formData.customerAddress || 'Counter Sale';
        }

        if (isEditMode) {
          alert('Invoice updated successfully!');
          handleFormPrint(printedPayload); // 🚀 সার্ভারের আসল ডাটা সহ প্রিন্ট হবে
        } else {
          alert(`Invoice created successfully! Invoice No: ${result.data.invoiceNo}`);
          setLastSavedInvoiceNo(result.data.invoiceNo); // স্ক্রিনে লেটেস্ট নম্বর দেখাবে
          
         // setReferenceIdNo('');
         // setReferenceName('');
        //  setAdjustedAmount(0);
          
         // handleFormPrint(printPayload);
         fetchNextInvoiceNumber(); 
         // handleNewInvoiceReset(); 
        }
    
  } catch (err) {
    console.error("সার্ভার কানেকশন ফেইল্ড:", err);
  } finally {
    setIsSubmitting(false);
  }
};







  //---- 08-07-2026
// ১ নম্বর ফাংশন: URL ID দিয়ে ডাটা আনার জন্য
const fetchInvoiceById = async (invoiceId) => {
  setIsLoading(true);
  try {
    const response = await fetch(`${SERVER_URL}/api/invoices/${invoiceId}`);
    const result = await response.json();
    if (result.success && result.data) {
      fillFormData(result.data); // ফর্ম ডাটা ফিল করার কমন ফাংশন
    }
  } catch (error) {
    console.error("Error fetching by ID:", error);
  } finally {
    setIsLoading(false);
  }
};

// ২ নম্বর ফাংশন: Invoice No ইনপুট দিলে ডাটা আনার জন্য
const fetchInvoiceByNumber = async (invoiceNum) => {
  if (!invoiceNum || id) return; // 💡 URL-এ আইডি থাকলে এই ফাংশনটি রান করার দরকার নেই
  
  setIsLoading(true);
  try {
    const response = await fetch(`${SERVER_URL}/api/invoices/invoice-no/${invoiceNum.trim()}`);
    const result = await response.json();

    if (result.success && result.data) {
      fillFormData(result.data); // ফর্ম ডাটা ফিল করার কমন ফাংশন
      alert("Invoice data loaded from Invoice Number!");
    }
  } catch (error) {
    console.error("Error fetching by Invoice No:", error);
  } finally {
    setIsLoading(false);
  }
};


// ২য় কমন ফাংশন: ফর্ম ডাটা পরিবর্তনের জন্য
const fillFormData = (invoiceData) => {
  setFormData({
    _id: invoiceData._id, // 💡 আপডেটের জন্য এটি মাস্ট লাগবে
    invoiceNo: invoiceData.invoiceNo || '',
    dealer: invoiceData.dealer?._id || invoiceData.dealer || '', 
    customerName: invoiceData.customerName || '',
    customerMobile: invoiceData.customerMobile || '',
    
    // আইটেম ম্যাপিং (আপনার অরিজিনাল কোড)
    items: invoiceData.items ? invoiceData.items.map(item => ({
      productId: item.product?._id || item.productId || item.product || '', 
      productName: item.productName || item.product?.name || '', 
      quantity: Number(item.quantity) || 1,
      unitPrice: Number(item.unitPrice) || 0,
      totalPrice: Number(item.totalPrice) || 0
    })) : [],
    
    subTotal: invoiceData.subTotal || 0,
    discount: invoiceData.discount || 0,
    tax: invoiceData.tax || 0,
    grandTotal: invoiceData.grandTotal || 0,
    paidAmount: invoiceData.paidAmount || 0,
    dueAmount: invoiceData.dueAmount || 0,
    paymentMethod: invoiceData.paymentMethod || 'Cash',
    paymentStatus: invoiceData.paymentStatus || 'Due',
    historyLog: invoiceData.historyLog || [],
    
    // 🆕 [NEW] ডাটাবেজ থেকে আসা এডভান্স ও রেফারেন্স ডাটা মেইন ফর্মে সেট করা
    advanceAdjustment: {
      employeeIdNo: invoiceData.advanceAdjustment?.employeeIdNo || '',
      employeeName: invoiceData.advanceAdjustment?.employeeName || '',
      adjustedAmount: invoiceData.advanceAdjustment?.adjustedAmount || 0,
      referenceIdNo: invoiceData.advanceAdjustment?.referenceIdNo || ''
    }
  });

  // ডিলার প্রোফাইল সিঙ্ক (সিনট্যাক্স এরর ফিক্সড)
  if (invoiceData.dealer) {
    setIsDealer(true);
    setDealerCode(invoiceData.dealer.dealerId || ''); 
    setFetchedDealerName(invoiceData.dealer.name || '');
    setFetchedDealerPhone(invoiceData.dealer.mobilePhoneNo || invoiceData.dealer.mobile || '');
    setFetchedDealerAddress(invoiceData.dealer.address || '');
  } else {
    setIsDealer(false); // 💡 সিনট্যাক্স প্লাস (+) এরর ফিক্স করা হয়েছে
    setDealerCode('');
    setFetchedDealerName('');
    setFetchedDealerPhone('');
    setFetchedDealerAddress('');
  }

  // 🆕 [NEW] লাইভ প্রিভিউ এবং ইনপুট বক্সে নামগুলো ভিজিবল রাখার জন্য স্টেট সিঙ্ক
  if (invoiceData.advanceAdjustment) {
    setAdvanceEmployeeIdNo && setAdvanceEmployeeIdNo(invoiceData.advanceAdjustment.employeeIdNo || '');
    setAdvanceEmployeeName && setAdvanceEmployeeName(invoiceData.advanceAdjustment.employeeName || '');
    setReferenceIdNo && setReferenceIdNo(invoiceData.advanceAdjustment.referenceIdNo || '');
    setAdjustedAmount && setAdjustedAmount(invoiceData.advanceAdjustment.adjustedAmount || 0);

    // যদি রেফারেন্সের নাম ডাটাবেজে স্টোর না থাকে, তবে আইডি দিয়ে পুনরায় নাম লাইভ কুয়েরি করা
    if (invoiceData.advanceAdjustment.referenceIdNo) {
      verifyIdAndGetName && verifyIdAndGetName(invoiceData.advanceAdjustment.referenceIdNo, 'REF');
    }
  } else {
    // যদি কোনো এডভান্স লিংক না থাকে, তবে স্টেটগুলো ক্লিন করা
    setAdvanceEmployeeIdNo && setAdvanceEmployeeIdNo('');
    setAdvanceEmployeeName && setAdvanceEmployeeName('');
    setReferenceIdNo && setReferenceIdNo('');
    setReferenceName && setReferenceName('');
  }
};


  useEffect(() => {
    fillFormData(formData
    ); // ফর্ম ডাটা ফিল করার কমন ফাংশন
  }, []);

  useEffect(() => {
  if (id) {
    // 💡 URL-এ id থাকলে সেই আইডি দিয়ে ডাটা নিয়ে আসবে
    fetchInvoiceById(id); 
  }
}, [id]);

// Advance Employee ID এবং Reference ID এর লাইভ ভেরিফিকেশন
const [advanceEmployeeIdNo, setAdvanceEmployeeIdNo] = useState('');
const [advanceEmployeeName, setAdvanceEmployeeName] = useState('');

// --- নতুন যুক্ত করা স্টেটসমূহ ---
const [employeeRank, setEmployeeRank] = useState(''); // ইউজারের র‍্যাংক সেভ রাখার জন্য
const [maxPercentage, setMaxPercentage] = useState(0); // সর্বোচ্চ কত % অগ্রিম কাটতে পারবে
const [nameLoading, setNameLoading] = useState({ emp: false }); // লোডিং ইন্ডিকেটর

 
// আইডি ভেরিফাই করে নাম এবং র‍্যাংক তুলে আনার ফাংশন
const verifyIdAndGetName = async (id, type) => {
  if (!id) return;
  const formattedId = id.trim().toUpperCase(); 

  setNameLoading(prev => ({ ...prev, emp: true }));
  try {
    const response = await axios.get(`${SERVER_URL}/api/users/details/${formattedId}`);
    const data = response.data;

    if (data && data.name) {
      setAdvanceEmployeeName(data.name);
      
      const rank = (data.currentRankPosition || "").toUpperCase().trim();
      setEmployeeRank(rank);

      // লাইভ পার্সেন্টেজ ক্যালকুলেশন
      let percentage = 0;
      if (rank === "AM" || rank === "RSM") {
        percentage = 15;
      } else if (rank !== "SALES REPRESENTATIVE" && rank !== "") {
        percentage = 20;
      }
      
      setMaxPercentage(percentage);

      // 💥 মেইন ফিক্স ১: অবজেক্টের গভীরতা আগে থেকেই ব্যাকআপ অবজেক্ট দিয়ে সুরক্ষিত করা
      setFormData(prev => ({
        ...prev,
        advanceAdjustment: {
          ...(prev?.advanceAdjustment || {}), // ওল্ড ডাটা থাকলে তা ব্যাকআপ রাখবে
          employeeIdNo: formattedId,
          employeeName: data.name,
          adjustedAmount: prev?.advanceAdjustment?.adjustedAmount || 0,
        }
      }));

    } else {
      setAdvanceEmployeeName('');
      setEmployeeRank('');
      setMaxPercentage(0);
      alert("❌ এই আইডি নম্বরের কোনো এমপ্লয়ি পাওয়া যায়নি।");
    }
  } catch (error) {
    console.error("Error verifying ID:", error);
    setAdvanceEmployeeName('');
    setEmployeeRank('');
    setMaxPercentage(0);
  } finally {
    setNameLoading(prev => ({ ...prev, emp: false }));
  }
};








  if (isLoading) {
    return <div>Loading invoice data...</div>;
  }

  return (

    // 2nd div wrapper for the form with max width and centered
    <div className="max-w-4xl mx-auto p-6 bg-white rounded-lg shadow-md my-10">
  <h2 className="text-2xl font-bold mb-6 text-gray-800 text-center border-b pb-3">
    {id ? 'Update Invoice' : 'Create New Invoice'}
  </h2>
  
  <form onSubmit={handleSubmit} className="space-y-6">
    {/* ইনভয়েস সার্চিং এবং নম্বর */}
    <div className="relative mb-6 max-w-md">
      <label className="block text-sm font-semibold text-gray-700 mb-2 tracking-wide flex items-center gap-1.5">
        <svg className="w-4 h-4 text-indigo-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
        </svg>
        Invoice Searching / No:
      </label>

      <div className="relative rounded-xl shadow-sm">
        <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
          <svg className="h-5 w-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
        </div>

        <input 
          type="text" 
          name="invoiceNo" 
          value={formData.invoiceNo || ''} 
          onChange={handleChange} 
          disabled={!!id} 
          onBlur={(e) => !id && fetchInvoiceByNumber(e.target.value)} 
          placeholder="Type Invoice No & press tab/click outside"
          className={`block w-full pl-11 pr-12 py-3 border rounded-xl text-red-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition duration-200 sm:text-sm font-medium
            ${!!id ? 'bg-gray-100 text-gray-500 border-gray-200 cursor-not-allowed shadow-none' : 'bg-white border-gray-300 hover:border-gray-400'}`}
        />

        {isLoading && (
          <div className="absolute inset-y-0 right-0 pr-3.5 flex items-center pointer-events-none">
            <svg className="animate-spin h-5 w-5 text-indigo-600" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
            </svg>
          </div>
        )}
      </div>
      
      {!id && (
        <p className="mt-1.5 text-xs text-gray-500 pl-1">
          💡 Tip: Type and click outside to auto-load old invoice data.
        </p>
      )}
    </div>

    {/* ডুপ্লেক্স সিরিয়াল নম্বর ডিসপ্লে */}
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      <div>
        <label className="block text-sm font-semibold text-gray-500">Expected Invoice No (Next)</label>
        <input 
          type="text" 
          readOnly 
          value={nextInvoiceNo} 
          className="mt-1 w-full p-2 border rounded bg-gray-50 font-mono font-bold text-gray-700 tracking-wider text-center" 
        />
      </div>
      <div>
        <label className="block text-sm font-semibold text-emerald-600">Last Saved Invoice No (Recent)</label>
        <input 
          type="text" 
          readOnly 
          value={lastSavedInvoiceNo} 
          className="mt-1 w-full p-2 border border-emerald-300 rounded bg-emerald-50 font-mono font-bold text-emerald-800 tracking-wider text-center" 
        />
      </div>
    </div>

    {/* Customer Type Selection */}
    <div className="flex gap-4 p-3 bg-gray-50 rounded">
      <label className="flex items-center gap-2 font-medium cursor-pointer">
        <input type="radio" checked={!isDealer} onChange={() => setIsDealer(false)} className="w-4 h-4" />
        General Customer (MRP)
      </label>
      <label className="flex items-center gap-2 font-medium cursor-pointer">
        <input type="radio" checked={isDealer} onChange={() => setIsDealer(true)} className="w-4 h-4" />
        Dealer (TP)
      </label>
    </div>

   {/* advanced: Dynamic Context Fields for Customer or Dealer */}


    {/* Dynamic Context Fields */}
    {!isDealer ? (
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-semibold text-gray-700">Customer Name</label>
          <input type="text" required value={formData.customerName} onChange={(e) => setFormData({...formData, customerName: e.target.value})} className="mt-1 w-full p-2 border rounded" placeholder="Enter customer name" />
        </div>
        <div>
          <label className="block text-sm font-semibold text-gray-700">Mobile Number</label>
          <input type="text" required value={formData.customerMobile} onChange={(e) => setFormData({...formData, customerMobile: e.target.value})} className="mt-1 w-full p-2 border rounded" placeholder="Enter mobile number" />
        </div>
      </div>
    ) : (
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-semibold text-gray-700">Dealer Code</label>
          <input type="text" value={dealerCode} onChange={(e) => setDealerCode(e.target.value)} className="mt-1 w-full p-2 border rounded text-sm uppercase" placeholder="e.g. DLR-0001" />
        </div>
        <div>
          <label className="block text-sm font-semibold text-gray-500">Verified Dealer Name</label>
          <input type="text" readOnly value={fetchedDealerName} className="mt-1 w-full p-2 border rounded bg-gray-100 text-sm font-medium text-emerald-700 border-emerald-300" placeholder="Type a valid dealer code..." />
        </div>
      </div>
    )}

    {/* Product Items Table */}
    <div className="space-y-3">
      <h3 className="text-lg font-semibold text-gray-700">Product Items</h3>
      {formData.items.map((item, index) => (
        <div key={index} className="grid grid-cols-12 gap-2 items-center bg-gray-50 p-2 rounded">
          <div className="col-span-5">
            <Select
              options={productOptions}
              isClearable
              placeholder="Product Name" 
              required
              value={productOptions.find(opt => opt.value === item.productId || opt.label === item.productName) || null}
              onChange={(selectedOption) => handleProductSelect(index, selectedOption)} 
              className="w-full text-sm" 
            />
          </div>
          {/* বাকি কলামগুলো (Quantity, Price, Remove button) আপনার কোড অনুযায়ী নিচে যুক্ত থাকবে */}
                      {/* ২. কোয়ান্টিটি ইনপুট */}
            <div className="col-span-2">
              <input 
                type="number" 
                placeholder="Qty" 
                min="1" 
                required 
                value={item.quantity || ''} 
                onChange={(e) => handleItemChange(index, 'quantity', Number(e.target.value))} 
                className="w-full p-2 border rounded-xl text-sm focus:ring-2 focus:ring-teal-500 focus:border-teal-500 outline-none" 
              />
            </div>

            {/* ৩. ইউনিট精度 প্রাইস ইনপুট (ডাইনামিক আইটেম ওয়াইজ) */}
            <div className="col-span-2">
              <input 
                type="number" 
                placeholder="Price" 
                min="0" 
                required 
                readOnly 
                value={item.unitPrice || ''} 
                onChange={(e) => handleItemChange(index, 'unitPrice', Number(e.target.value))} 
                className="w-full p-2 border rounded-xl text-sm bg-gray-50 text-gray-600 cursor-not-allowed outline-none" 
              />
            </div>

            {/* ৪. টোটাল প্রাইজ ক্যালকুলেশন */}
            <div className="col-span-2 text-right font-semibold text-sm text-slate-700">
              ৳{((item.quantity || 0) * (item.unitPrice || 0)).toFixed(2)}
            </div>

            {/* ৫. রো ডিলিট বাটন */}
            <div className="col-span-1 text-center">
              <button 
                type="button" 
                onClick={() => removeItemRow(index)} 
                className="text-red-400 hover:text-red-600 font-bold text-xl transition-colors"
              >
                ×
              </button>
            </div>
          </div>
        ))}

        <button 
          type="button" 
          onClick={addItemRow} 
          className="text-xs bg-teal-50 border border-teal-200 text-teal-700 px-3 py-2 rounded-lg hover:bg-teal-100 transition duration-200 font-semibold flex items-center gap-1"
        >
          + Add Product Item
        </button>
    </div>

    {/* 🆕 [NEW SECTION]: Advance Employee Ledger & Reference Assignment ID Setup */}
    <div className="p-4 border border-teal-100 bg-slate-50/50 rounded-xl space-y-4 shadow-inner">
      <h3 className="text-sm font-bold text-teal-800 uppercase tracking-wider flex items-center gap-1.5">
        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
        </svg>
        Deduction Settings
      </h3>
      
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* ১. Advance Employee ID Input */}
        <div>
          <label className="block text-sm font-semibold text-gray-700">Advance Employee ID (MKT-XXXX)</label>
          <div className="relative mt-1">
            <input 
              type="text" 
              value={advanceEmployeeIdNo} 
              onChange={(e) => setAdvanceEmployeeIdNo(e.target.value)} 
              onBlur={() => verifyIdAndGetName(advanceEmployeeIdNo, 'EMP')}
              className="w-full p-2 border border-gray-300 rounded-xl focus:ring-2 focus:ring-teal-500 focus:border-teal-500 outline-none uppercase font-medium placeholder-gray-400 text-sm bg-white"
              placeholder="e.g. MKT-0002" 
            />
            {nameLoading.emp && (
              <span className="absolute right-3 top-2.5 animate-spin h-4 w-4 border-2 border-teal-600 border-t-transparent rounded-full" />
            )}
          </div>
          
          {/* ডাইনামিক এমপ্লয়ি নাম এবং র‍্যাংক ব্যাজ */}
          {advanceEmployeeName && (
            <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
              <div className="flex items-center gap-1.5 px-2.5 py-1 bg-teal-50 text-teal-700 border border-teal-200 text-xs font-semibold rounded-md shadow-sm">
                <span className="w-1.5 h-1.5 rounded-full bg-teal-500 animate-pulse" />
                Deduct From: {advanceEmployeeName}
              </div>
              {employeeRank && (
                <div className="px-2 py-1 bg-purple-50 text-purple-700 border border-purple-200 text-xs font-bold rounded-md uppercase">
                  Rank: {employeeRank} ({maxPercentage}%)
                </div>
              )}
            </div>
          )}
        </div>

        {/* ২. Adjusted Amount Entry Field (Hand Entry) */}
        <div>
          <label className="block text-sm font-semibold text-gray-700">Adjusted Advance Amount (Entry)</label>
          <div className="relative mt-1">
           <input 
            type="number" 
            min="0"
            value={formData.advanceAdjustment?.adjustedAmount || ''} 
            onChange={(e) => {
              let val = Number(e.target.value) || grandTotal || 0;
              
              // 💥 ১. এক্সটার্নাল ভেরিয়েবল ছাড়া সরাসরি formData থেকে গ্র্যান্ড টোটাল রিড করা হলো (২৫২০০.০০ টাকা)
              const currentGrandTotal = Number(formData.grandTotal) || grandTotal || 0;
              
              // ২. স্টেট ব্যাকআপ ভ্যালিডেশন
              let livePercentage = maxPercentage;
              if (livePercentage === 0 && employeeRank) {
                if (employeeRank === "AM" || employeeRank === "RSM" || employeeRank === "SALES REPRESENTATIVE") livePercentage = 15;
                else if (employeeRank !== "") livePercentage = 20;
              }

              // ৩. লাইভ লিমিট ক্যালকুলেশন (২৫২০০ * ২০ / ১০০ = ৫০৪০ টাকা)
              const maxAllowedAmount = (currentGrandTotal || grandTotal || 0) * livePercentage / 100;
              
              // ৪. লিমিট লক ভ্যালিডেশন
              if (livePercentage > 0 && val > maxAllowedAmount) {
                val = maxAllowedAmount; 
              }

              setFormData(prev => ({
                ...prev,
                advanceAdjustment: {
                  ...prev.advanceAdjustment,
                  adjustedAmount: val,
                  employeeIdNo: advanceEmployeeIdNo.trim().toUpperCase(),
                  employeeName: advanceEmployeeName
                }
              }));
            }}
            className="w-full p-2 border border-gray-300 rounded-xl font-bold text-sm outline-none focus:ring-2 focus:ring-teal-500 focus:border-teal-500 text-teal-800 bg-white"
            placeholder="0.00" 
            disabled={!employeeRank} 
          />


            <span className="absolute right-3 top-2 text-gray-400 font-medium">৳</span>
          </div>
          
          {/* ৩. [DYNAMIC LIMIT HELPER]: ইউজারকে সর্বোচ্চ কত টাকা কাটা যাবে তা লাইভ হিসাব করে দেখানোর জন্য */}
         {employeeRank && (
          <p className="mt-1.5 text-[11px] text-gray-500 pl-1">
            💡 এই ইনভয়েসের (৳{null || (Number(formData.grandTotal) || Number(grandTotal) || 0).toFixed(2)}) এর সর্বোচ্চ <span className="font-bold text-teal-700">{maxPercentage}%</span> অর্থাৎ সর্বোচ্চ <span className="font-bold text-purple-700">৳{((Number(formData.grandTotal) || Number(grandTotal) || 0) * maxPercentage / 100).toFixed(2)}</span> অগ্রিম সমন্বয় করা যাবে।
          </p>
        )}

        </div>

        {/* ৪. [DYNAMIC BANNER]: লিমিট ক্রস করার চেষ্টা করলে বা ওল্ড অ্যামাউন্ট মনে করানোর জন্য এডিট মোড ব্যানার */}
        {(id || formData?._id) && formData.advanceAdjustment?.adjustedAmount > 0 && (
          <div className="md:col-span-2 p-3 bg-amber-50 border border-amber-200 rounded-xl flex items-center justify-between text-sm text-amber-800 font-medium shadow-sm">
            <div className="flex items-center gap-2">
              <svg className="w-5 h-5 text-amber-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 11l3-3m0 0l3 3m-3-3v8m0-13a9 9 0 110 18 9 9 0 010-18z" />
              </svg>
              <span>এই ইনভয়েসটিতে বর্তমানে সর্বমোট অগ্রিম সমন্বয় করা আছে:</span>
            </div>
            <span className="text-base font-bold bg-amber-200/60 px-3 py-1 rounded-lg">
              ৳{Number(formData.advanceAdjustment.adjustedAmount).toFixed(2)}
            </span>
          </div>
        )}
      </div>
    </div>


      {/* Billing & Settlement Summaries */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 border-t border-slate-100 pt-5">
        <div className="space-y-4">
          <h4 className="font-bold text-sm text-slate-800 uppercase tracking-wide">Payment Information</h4>
          <div>
            <label className="block text-xs font-semibold text-gray-600">Payment Method</label>
            <select 
              value={formData.paymentMethod} 
              onChange={(e) => setFormData({...formData, paymentMethod: e.target.value})} 
              className="mt-1 w-full p-2 border rounded-xl text-sm bg-white focus:ring-2 focus:ring-teal-500 focus:border-teal-500 outline-none"
            >
              <option value="Cash">Cash</option>
              <option value="Bkash">Bkash</option>
              <option value="Nagad">Nagad</option>
              <option value="Bank Transfer">Bank Transfer</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-600">Paid Amount (Received Today)</label>
            <input 
              type="number" 
              min="0" 
              value={formData.paidAmount} 
              onChange={(e) => setFormData({...formData, paidAmount: e.target.value})} 
              className="mt-1 w-full p-2 border rounded-xl text-sm focus:ring-2 focus:ring-teal-500 focus:border-teal-500 outline-none" 
            />
          </div>
        </div>

        {/* Financial Calculation Summary (৳ টাকা কারেন্সিতে কনভার্ট করা হয়েছে) */}
        <div className="bg-slate-50 border border-slate-100 p-5 rounded-xl space-y-3 text-sm">
          <div className="flex justify-between text-gray-600">
            <span>Sub Total:</span>
            <span className="font-semibold text-slate-800">৳{subTotal.toFixed(2)}</span>
          </div>
          <div className="flex justify-between items-center text-gray-600">
            <span>Discount (-):</span>
            <input 
              type="number" 
              min="0" 
              value={formData.discount} 
              onChange={(e) => setFormData({...formData, discount: e.target.value})} 
              className="w-24 p-1.5 border rounded-lg text-right text-sm focus:ring-2 focus:ring-teal-500 focus:border-teal-500 outline-none" 
            />
          </div>
          <div className="flex justify-between items-center text-gray-600">
            <span>Tax/Vat (+):</span>
            <input 
              type="number" 
              min="0" 
              value={formData.tax} 
              onChange={(e) => setFormData({...formData, tax: e.target.value})} 
              className="w-24 p-1.5 border rounded-lg text-right text-sm focus:ring-2 focus:ring-teal-500 focus:border-teal-500 outline-none" 
            />
          </div>
          <hr className="border-dashed border-slate-200" />
          <div className="flex justify-between font-bold text-base text-slate-800">
            <span>Grand Total:</span>
            <span className="text-teal-700">৳{grandTotal.toFixed(2)}</span>
          </div>
          <div className="flex justify-between font-bold text-red-600">
            <span>Due Amount:</span>
            <span>৳{dueAmount.toFixed(2)}</span>
          </div>

          {/* 💡 [NEW NOTICE]: মাস শেষের ডিডাকশনের গাইডবক্স */}
          {advanceEmployeeName && (
            <div className="mt-3 text-[11px] leading-relaxed text-teal-800 bg-teal-50/70 border border-teal-100 p-2 rounded-lg font-medium">
              ℹ️ এই ইনভয়েসটি সফলভাবে সাবমিট বা আপডেট করার পর মাস শেষে <strong>{advanceEmployeeName}</strong>-এর চূড়ান্ত বিল থেকে অগ্রিম ব্যালেন্স সমন্বয় করা হবে।
            </div>
          )}
        </div>
      </div>

      {/* Action Row: Save Invoice & Printer Actions */}
      <div className="flex flex-wrap sm:flex-nowrap gap-3 pt-5 border-t border-slate-100">
        {/* Primary Save/Update Action (Teal Gradient Theme) */}
        <button 
          type="submit" 
          disabled={isSubmitting}
          className="w-full sm:w-auto bg-gradient-to-r from-teal-700 to-teal-600 hover:from-teal-800 hover:to-teal-700 text-white font-bold px-8 py-3 rounded-xl shadow-md transition transform active:scale-95 disabled:from-slate-300 disabled:to-slate-300 disabled:cursor-not-allowed flex items-center justify-center gap-2 text-sm whitespace-nowrap"
        >
          {isSubmitting ? (
            <span className="animate-spin h-4 w-4 border-2 border-white border-t-transparent rounded-full" />
          ) : (id || formData?._id) ? (
            'Update Invoice' 
          ) : (
            'Create Invoice'
          )}
        </button>

        {/* Reset / New Invoice Button */}
        <button 
          type="button" 
          onClick={handleNewInvoiceReset}
          className="w-full sm:w-auto bg-slate-800 text-white font-semibold py-3 px-6 rounded-xl hover:bg-slate-900 transition duration-200 text-sm whitespace-nowrap"
        >
          + New Invoice
        </button>

        {/* ১. ইনভয়েস প্রিন্ট বাটন */}
        <button 
          type="button" 
          className="w-full sm:w-auto bg-blue-600 hover:bg-blue-700 text-white font-semibold py-3 px-5 rounded-xl shadow-sm flex items-center justify-center gap-1.5 text-sm transition-all whitespace-nowrap"
          onClick={() => handleFormPrint(formData)}
        >
          🖨️ Print Invoice
        </button>
        
        {/* ২. চালান প্রিন্ট বাটন */}
        <button 
          type="button" 
          className="w-full sm:w-auto bg-emerald-600 hover:bg-emerald-700 text-white font-semibold py-3 px-5 rounded-xl shadow-sm flex items-center justify-center gap-1.5 text-sm transition-all whitespace-nowrap"
          onClick={() => handleFormPrintChallan(formData)}
        >
          📦 Print Challan
        </button>
      </div>

      {/* ফর্মের নিচে হিস্ট্রি লগের টেবিল দেখাবে */}
      <InvoiceHistoryTable logs={formData.historyLog || []} />
    </form>
  </div>

  );
};


export default InvoiceForm;