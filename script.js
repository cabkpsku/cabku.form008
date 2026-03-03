 const FETCH_API_URL = "https://script.google.com/macros/s/AKfycbx2HOFb452FfzX4ktZfi6NVq4foxKju9n0D21w3Dk8oGAzXLezDsWbeL3HdlVya9mhPlw/exec";

  // --------------------------------------------------------
  // 🗓️ 1. ระบบจัดการวันที่แบบ Dropdown (รองรับ ปี พ.ศ.)
  // --------------------------------------------------------
  const thMonths = ['มกราคม', 'กุมภาพันธ์', 'มีนาคม', 'เมษายน', 'พฤษภาคม', 'มิถุนายน', 'กรกฎาคม', 'สิงหาคม', 'กันยายน', 'ตุลาคม', 'พฤศจิกายน', 'ธันวาคม'];
  const currentYearCE = new Date().getFullYear();

  function initDateDropdowns(idSuffix) {
    const mSelect = document.getElementById(`date${idSuffix}_m`);
    const ySelect = document.getElementById(`date${idSuffix}_y`);

    if(!mSelect || !ySelect) return;

    thMonths.forEach((m, i) => { mSelect.add(new Option(m, i + 1)); });

    for(let i = 0; i <= 5; i++) {
      let y = currentYearCE + i;
      ySelect.add(new Option(y + 543, y)); 
    }
    updateDays(idSuffix);
  }

  function updateDays(idSuffix) {
    const dSelect = document.getElementById(`date${idSuffix}_d`);
    const mSelect = document.getElementById(`date${idSuffix}_m`);
    const ySelect = document.getElementById(`date${idSuffix}_y`);
    
    let month = parseInt(mSelect.value) || 1;
    let year = parseInt(ySelect.value) || currentYearCE;
    
    let maxDays = new Date(year, month, 0).getDate();
    let currentSelectedDay = parseInt(dSelect.value) || 0;

    dSelect.options.length = 1;

    for(let i = 1; i <= maxDays; i++) {
      let opt = new Option(i, i);
      if(i === currentSelectedDay) opt.selected = true;
      dSelect.add(opt);
    }
  }

  function updateHiddenDate(idSuffix) {
    const d = document.getElementById(`date${idSuffix}_d`).value;
    const m = document.getElementById(`date${idSuffix}_m`).value;
    const y = document.getElementById(`date${idSuffix}_y`).value;
    const hidden = document.getElementById(`date${idSuffix}_hidden`);

    if(d && m && y) {
      hidden.value = `${y}-${m.padStart(2, '0')}-${d.padStart(2, '0')}`;
    } else {
      hidden.value = "";
    }
  }

  function toggleEndDate(show) {
    const btnWrap = document.getElementById('btn-add-date-wrap');
    const date2Wrap = document.getElementById('wrapper-date2');
    const hiddenDate2 = document.getElementById('date2_hidden');

    if(show) {
      btnWrap.style.display = 'none';
      date2Wrap.style.display = 'flex';
    } else {
      btnWrap.style.display = 'flex';
      date2Wrap.style.display = 'none';
      
      document.getElementById('date2_d').selectedIndex = 0;
      document.getElementById('date2_m').selectedIndex = 0;
      document.getElementById('date2_y').selectedIndex = 0;
      hiddenDate2.value = ''; 
    }
  }

  window.addEventListener('DOMContentLoaded', () => {
    initDateDropdowns(1);
    initDateDropdowns(2);
  });

  // --------------------------------------------------------
  // 🔐 2. ระบบ Modal (OTP และ ดึงเอกสาร)
  // --------------------------------------------------------
  function openModal() { document.getElementById('authModal').style.display = 'flex'; }
  function closeModal() { 
    document.getElementById('authModal').style.display = 'none'; 
    document.getElementById('otp_step1').style.display = 'block';
    document.getElementById('otp_step2').style.display = 'none';
    document.getElementById('docs_step').style.display = 'none';
    document.getElementById('log_email').value = '';
    document.querySelectorAll('.pin-otp').forEach(i => i.value = '');
  }

  function reqOtp() {
    const email = document.getElementById('log_email').value;
    if(!email) return alert("กรุณาระบุอีเมลที่ใช้ยื่นคำร้อง");
    document.getElementById('otp_step1').style.display = 'none';
    document.getElementById('login-loading').style.display = 'block';
    
    fetch(FETCH_API_URL, {
      method: 'POST', redirect: 'follow',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ action: 'sendOtp', email: email })
    })
    .then(res => res.json())
    .then(res => {
      document.getElementById('login-loading').style.display = 'none';
      if(res.status === 'success') {
        document.getElementById('otp_step2').style.display = 'block';
        document.querySelector('.pin-otp').focus();
      } else {
        alert(res.message || "เกิดข้อผิดพลาด");
        document.getElementById('otp_step1').style.display = 'block';
      }
    }).catch(err => {
      alert("ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์ได้");
      document.getElementById('login-loading').style.display = 'none';
      document.getElementById('otp_step1').style.display = 'block';
    });
  }

  function verifyOtp() {
    const email = document.getElementById('log_email').value;
    const otp = Array.from(document.querySelectorAll('.pin-otp')).map(x=>x.value).join('');
    if(otp.length < 6) return alert("กรุณากรอกรหัส PIN ให้ครบ 6 หลัก");
    
    document.getElementById('otp_step2').style.display = 'none';
    document.getElementById('login-loading').style.display = 'block';
    
    fetch(FETCH_API_URL, {
      method: 'POST', redirect: 'follow',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ action: 'verifyOtp', email: email, otp: otp })
    })
    // ---- เปลี่ยนบล็อก .then ตรงนี้เพื่อดักดู Error จริงๆ ----
    .then(async res => {
      const textResponse = await res.text(); // อ่านค่าที่ส่งกลับมาเป็นข้อความก่อน
      try {
        return JSON.parse(textResponse); // ลองแปลงเป็น JSON
      } catch (err) {
        // ถ้าแปลงไม่ได้ แปลว่า GAS พ่นหน้า Error ออกมา ให้โยนข้อความนั้นออกมาดู
        throw new Error(textResponse); 
      }
    })
    .then(res => {
      document.getElementById('login-loading').style.display = 'none';
      if(res.status === 'success') {
        // ... (โค้ดแสดงเอกสารเหมือนเดิม) ...
        document.getElementById('docs_step').style.display = 'block';
        document.getElementById('u_email_pill').innerText = email;
        const box = document.getElementById('doc_container');
        box.innerHTML = res.data && res.data.length ? res.data.map(d => `
          <div class="doc-card">
            <div class="doc-info" style="flex:1;">
              <h4 style="margin:0 0 5px 0; color:var(--text-blue); font-weight:700;">${d.title}</h4>
              <p style="margin:0; font-size:13px; color:var(--text-muted);">วันที่บันทึก: ${d.date}</p>
            </div>
            <a href="${d.dl}" target="_blank" class="cabku-btn-dark" style="padding:10px 15px;">โหลด</a>
          </div>`).join('') : '<p style="text-align:center; padding:20px; color:#94a3b8;">ไม่พบประวัติการขอเอกสารจากอีเมลนี้</p>';
      } else {
        alert(res.message || "รหัสผิดพลาด");
        document.getElementById('otp_step2').style.display = 'block';
      }
    })
    .catch(err => {
      document.getElementById('login-loading').style.display = 'none';
      document.getElementById('otp_step2').style.display = 'block';
      
      // ให้มัน Alert Error จริงๆ ออกมาให้เราเห็น
      console.error(err);
      alert("Error จากเซิร์ฟเวอร์: " + err.message.substring(0, 150)); 
    });
  }

  // --------------------------------------------------------
  // 📝 3. ระบบฟอร์มหลัก (Validation & UX Helpers)
  // --------------------------------------------------------
  function validateForm(f) {
    if(f.prefix.value === 'อื่นๆ' && !f.prefix_other.value.trim()) { alert('กรุณาระบุคำนำหน้าอื่นๆ'); return false; }
    if(document.getElementById('org_zipcode_hidden').value.length < 5) { alert('กรุณากรอกรหัสไปรษณีย์หน่วยงานให้ครบ 5 หลัก'); return false; }

    const purposes = f.querySelectorAll('input[name="purpose"]:checked');
    if(purposes.length === 0) { alert('กรุณาเลือกวัตถุประสงค์ของการขอรับบริการอย่างน้อย 1 ข้อ'); return false; }
    const pOther = f.querySelector('input[name="purpose"][value="อื่นๆ"]');
    if(pOther && pOther.checked && !f.purpose_other.value.trim()) { alert('กรุณาระบุวัตถุประสงค์อื่นๆ'); return false; }

    const svc = f.querySelector('input[name="services"]:checked');
    if(!svc) { alert('กรุณาเลือกรายการที่ต้องการขอรับบริการ'); return false; }
    if(!f.description.value.trim()) { alert('กรุณาระบุเรื่องที่ต้องการขอรับบริการให้ชัดเจน'); return false; }

    const loc = f.querySelector('input[name="location"]:checked');
    if(!loc) { alert('กรุณาเลือกสถานที่ขอรับบริการ'); return false; }
    
    if(loc.value === 'หน่วยงานภายใน มหาวิทยาลัยเกษตรศาสตร์' && (!f.input_text_4.value.trim() || !f.input_text_11.value.trim())) { alert('กรุณาระบุชื่อหน่วยงานภายในและวิทยาเขต'); return false; }
    if(loc.value === 'หน่วยงานภายนอก' && !f.input_text_5.value.trim()) { alert('กรุณาระบุชื่อหน่วยงานภายนอก'); return false; }
    if(loc.value === 'อื่นๆ' && !f.loc_other.value.trim()) { alert('กรุณาระบุสถานที่อื่นๆ'); return false; }

    if(loc.value.includes('แปลง') || loc.value.includes('โรงเรือน')) {
      const pZip = document.getElementById('plot_zipcode_hidden').value;
      if(pZip.length > 0 && pZip.length < 5) { alert('กรุณากรอกรหัสไปรษณีย์แปลง/โรงเรือนให้ครบ 5 หลัก'); return false; }
    }
    return true; 
  }

  function resetForm() {
    document.getElementById('cabku-form').reset();
    document.getElementById('cabku-form').style.display = 'block';
    document.getElementById('cabku-success').style.display = 'none';
    document.getElementById('cabku-loading').style.display = 'none';
    
    document.getElementById('p_other').style.display = 'none';
    document.getElementById('purpose_other_wrap').style.display = 'none';
    document.getElementById('service-details-box').style.display = 'none';
    document.getElementById('box-inside').style.display = 'none';
    document.getElementById('box-outside').style.display = 'none';
    document.getElementById('box-other-loc').style.display = 'none';
    document.getElementById('plot-details-box').style.display = 'none';
    
    toggleEndDate(false);
    document.getElementById('date1_d').selectedIndex = 0;
    document.getElementById('date1_m').selectedIndex = 0;
    document.getElementById('date1_y').selectedIndex = 0;
    document.getElementById('date1_hidden').value = '';
    
    document.querySelectorAll('.cabku-pin-input:not(.pin-otp)').forEach(el => el.value = '');
    document.getElementById('org_zipcode_hidden').value = '';
    document.getElementById('plot_zipcode_hidden').value = '';
    
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function toggleServiceBox() { document.getElementById('service-details-box').style.display = 'block'; }

  function checkLoc(radio) {
    const v = radio.value;
    document.getElementById('box-inside').style.display = 'none';
    document.getElementById('box-outside').style.display = 'none';
    document.getElementById('box-other-loc').style.display = 'none';
    document.getElementById('plot-details-box').style.display = 'none';
    
    if(v === 'หน่วยงานภายใน มหาวิทยาลัยเกษตรศาสตร์') document.getElementById('box-inside').style.display = 'block';
    if(v === 'หน่วยงานภายนอก') document.getElementById('box-outside').style.display = 'block';
    if(v === 'อื่นๆ') document.getElementById('box-other-loc').style.display = 'block';

    const plotBox = document.getElementById('plot-details-box');
    if(v === 'แปลงเกษตร / สวนไม้ผล' || v === 'โรงเรือน') {
      plotBox.style.display = 'block';
      document.getElementById('lbl-plot-name').innerHTML = v === 'โรงเรือน' ? '<svg class="cabku-label-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"></path><polyline points="9 22 9 12 15 12 15 22"></polyline></svg>ชื่อโรงเรือน (ถ้ามี)' : '<svg class="cabku-label-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"></path><polyline points="9 22 9 12 15 12 15 22"></polyline></svg>ชื่อแปลง / ชื่อสวน (ถ้ามี)';
      document.getElementById('lbl-plot-addr').innerHTML = v === 'โรงเรือน' ? '<svg class="cabku-label-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"></path><circle cx="12" cy="10" r="3"></circle></svg>ที่ตั้งโรงเรือน (ที่อยู่โดยละเอียด)' : '<svg class="cabku-label-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"></path><circle cx="12" cy="10" r="3"></circle></svg>ที่ตั้งแปลงเกษตร / สวนไม้ผล (ที่อยู่โดยละเอียด)';
    }
  }

  function chgQty(val) {
    let inp = document.getElementById('duration_input');
    let nv = parseInt(inp.value) + val;
    inp.value = nv < 1 ? 1 : nv;
  }

  document.querySelectorAll('.cabku-mask-phone').forEach(el => {
    el.addEventListener('input', e => {
      let x = e.target.value.replace(/\D/g, '').match(/(\d{0,3})(\d{0,3})(\d{0,4})/);
      e.target.value = !x[2] ? x[1] : x[1] + '-' + x[2] + (x[3] ? '-' + x[3] : '');
    });
  });

  const doms = ["@gmail.com", "@hotmail.com", "@outlook.com", "@ku.ac.th"];
  function showEmailSug(el, listId) {
    const val = el.value;
    const list = document.getElementById(listId);
    if(!val || val.includes('@')) { list.style.display='none'; return; }
    list.innerHTML = doms.map(d => `<div class="cabku-sug-item" onclick="selectEmail('${val}${d}', '${el.id}', '${listId}')">${val}${d}</div>`).join('');
    list.style.display = 'block';
  }
  function selectEmail(val, inputId, listId) {
    document.getElementById(inputId).value = val;
    document.getElementById(listId).style.display = 'none';
  }

  function setupPinInputs(inputClass, hiddenId) {
    const inputs = document.querySelectorAll('.' + inputClass);
    const hidden = document.getElementById(hiddenId);
    inputs.forEach((input, index) => {
      input.addEventListener('input', (e) => {
        input.value = input.value.replace(/[^0-9]/g, '');
        if (input.value && index < inputs.length - 1) inputs[index + 1].focus();
        if(hidden) hidden.value = Array.from(inputs).map(inp => inp.value).join('');
      });
      input.addEventListener('keydown', (e) => {
        if (e.key === 'Backspace' && !input.value && index > 0) inputs[index - 1].focus();
      });
      input.addEventListener('paste', (e) => {
        e.preventDefault();
        const pasted = e.clipboardData.getData('text').replace(/[^0-9]/g, '').slice(0, inputs.length);
        pasted.split('').forEach((char, i) => { if(inputs[index + i]) inputs[index + i].value = char; });
        if (index + pasted.length < inputs.length) inputs[index + pasted.length].focus();
        else inputs[inputs.length - 1].focus();
        if(hidden) hidden.value = Array.from(inputs).map(inp => inp.value).join('');
      });
    });
  }
  setupPinInputs('org-pin', 'org_zipcode_hidden');
  setupPinInputs('plot-pin', 'plot_zipcode_hidden');
  setupPinInputs('pin-otp');

  // --------------------------------------------------------
  // 🚀 4. ระบบ Submit ข้อมูลไปยัง Google Sheet
  // --------------------------------------------------------
  function submitForm(f) {
    document.getElementById('cabku-form').style.display = 'none';
    document.getElementById('cabku-loading').style.display = 'block';
    
    let p = 0; 
    let pBar = document.getElementById('prog_fill'); 
    let pText = document.getElementById('prog_text');
    let intv = setInterval(() => { 
      if(p < 95) { p += Math.random() * 8; if(p>95) p=95; } 
      pBar.style.width = p + '%'; 
      pText.innerText = Math.floor(p) + '%'; 
    }, 300);

    const fd = new FormData(f);
    const obj = {};
    fd.forEach((v, k) => {
      if(!obj[k]) obj[k] = v;
      else { if(!Array.isArray(obj[k])) obj[k] = [obj[k]]; obj[k].push(v); }
    });

    fetch(FETCH_API_URL, {
      method: 'POST',
      redirect: 'follow',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ action: 'submitForm', payload: obj })
    })
    .then(res => res.json())
    .then(res => {
      clearInterval(intv); 
      pBar.style.width = '100%'; 
      pText.innerText = '100%';
      
      setTimeout(() => {
        document.getElementById('cabku-loading').style.display = 'none';
        if(res.status === 'success') {
          document.getElementById('cabku-success').style.display = 'block';
          document.getElementById('res-id').innerText = res.id.split(' - ')[0];
          document.getElementById('res-view').href = res.view;
          document.getElementById('res-dl').href = res.download;
        } else { alert('Error: ' + res.message); document.getElementById('cabku-form').style.display = 'block'; }
      }, 600);
    })
    .catch(err => {
      clearInterval(intv);
      alert("ไม่สามารถส่งข้อมูลได้ กรุณาลองใหม่อีกครั้ง");
      document.getElementById('cabku-loading').style.display = 'none';
      document.getElementById('cabku-form').style.display = 'block';
    });
  }
