const firebaseConfig = {
    apiKey: "AIzaSyCsDLuBO7vc4lN-QyWbsTdcN5_xYQ_ToQQ",
    authDomain: "quanlyho-80e53.firebaseapp.com",
    databaseURL: "https://quanlyho-80e53-default-rtdb.asia-southeast1.firebasedatabase.app/",
    projectId: "quanlyho-80e53",
    storageBucket: "quanlyho-80e53.firebasestorage.app",
    messagingSenderId: "790467406194",
    appId: "1:790467406194:web:5fdfc344a3aaadf02cd5eb",
    measurementId: "G-RHWEN9W7DV"
};

if (!firebase.apps.length) firebase.initializeApp(firebaseConfig);
const db = firebase.database();

let appData = JSON.parse(localStorage.getItem('tamLongData')) || {};
let tempCategory = "";
let tempHo = {};

// Biến hỗ trợ Tìm kiếm & Phục hồi màn hình tìm kiếm
let currentSearchResults = [];
let currentSearchKey = "";
let currentSearchLabel = "";
let currentSearchKeyword = "";

const RESIDENCE_TYPES = [
    "Thường trú",
    "Tạm trú",
    "Khai báo nơi ở hiện tại",
    "Lưu trú tại nhà trọ cho thuê"
];

/* --- System & Utility --- */
function handleLogin() {
    const user = document.getElementById('username').value;
    const pass = document.getElementById('password').value;
    const msg = document.getElementById('login-msg');

    if (!user || !pass) return msg.innerText = "Vui lòng nhập đủ thông tin";
    msg.innerText = "Đang kiểm tra...";

    db.ref('users/' + user).once('value').then(snapshot => {
        const data = snapshot.val();
        // Dùng == để so sánh đúng dù Firebase trả về chuỗi hay số
        if (data && data.password == pass && data.status == 1) {
            document.getElementById('login-screen').classList.add('hidden');
            document.getElementById('dashboard-screen').classList.remove('hidden');
        } else {
            msg.innerText = "Sai mật khẩu hoặc chưa được duyệt!";
        }
    }).catch(error => msg.innerText = "Lỗi kết nối: " + error.message);
}

function logout() { location.reload(); }

function openModal(content) {
    document.getElementById('modal-body').innerHTML = content;
    document.getElementById('main-modal').style.display = "block";
}

function closeModal() { document.getElementById('main-modal').style.display = "none"; }

function saveData() { localStorage.setItem('tamLongData', JSON.stringify(appData)); }

function formatDobInput(e) {
    let val = e.target.value.replace(/\D/g, '');
    if (val.length > 8) val = val.slice(0, 8);
    if (val.length >= 5) e.target.value = `${val.slice(0, 2)}/${val.slice(2, 4)}/${val.slice(4)}`;
    else if (val.length >= 3) e.target.value = `${val.slice(0, 2)}/${val.slice(2)}`;
    else e.target.value = val;
}

/* --- Household Management --- */
function showAddHouseholdRoot() {
    const options = RESIDENCE_TYPES.map(k => `<option value="${k}">${k}</option>`).join('');
    openModal(`
        <h2>Chọn Hình Thức Cư Trú</h2>
        <div class="form-group">
            <label>Bạn muốn thêm hộ vào danh sách nào?</label>
            <select id="select-res-type" style="padding: 12px; width: 100%; font-size: 16px; border: 2px solid #3498db; border-radius: 5px;">
                ${options}
            </select>
        </div>
        <div style="text-align: right; margin-top: 20px;">
            <button class="btn-success" onclick="confirmTypeToAdd()">Tiếp tục nhập Hộ</button>
        </div>
    `);
}

function confirmTypeToAdd() {
    tempCategory = document.getElementById('select-res-type').value;
    if (!tempCategory) return alert("Vui lòng chọn loại hình");
    showAddHouseholdForm();
}

function showAddHouseholdForm() {
    openModal(`
        <h2>Thêm Hộ mới (${tempCategory})</h2>
        <div class="form-group"><label>Mã số hộ:</label><input type="text" id="ho-id"></div>
        <div class="form-group"><label>Địa chỉ:</label><input type="text" id="ho-addr"></div>
        <button class="btn-success" onclick="processAddHo()">Tiếp tục thêm thành viên</button>
    `);
}

function processAddHo() {
    const id = document.getElementById('ho-id').value;
    const addr = document.getElementById('ho-addr').value;
    if (!id || !addr) return alert("Vui lòng nhập mã hộ và địa chỉ");

    tempHo = { id, address: addr, members: [] };
    showAddMemberForm();
}

/* --- Member Management --- */
function showAddMemberForm() { renderMemberForm("Thêm thành viên mới", "saveMember"); }

function showAddMemberToExisting(category, hoIndex) {
    renderMemberForm(`Thêm thành viên (Hộ: ${appData[category][hoIndex].id})`, "processSaveMemberToExisting", category, hoIndex);
}

function renderMemberForm(title, saveFunc, arg1 = null, arg2 = null) {
    const args = arg1 ? `'${arg1}', ${arg2}` : '';
    openModal(`
        <h2>${title}</h2>
        <div class="grid-2">
            <div class="form-group"><label>Họ và tên:</label><input type="text" id="mem-name"></div>
            <div class="form-group"><label>Năm sinh (dd/MM/yyyy):</label><input type="text" id="mem-dob" oninput="formatDobInput(event)" placeholder="Ví dụ: 02/08/1998"></div>
            <div class="form-group"><label>Giới tính:</label><select id="mem-gender"><option>Nam</option><option>Nữ</option></select></div>
            <div class="form-group"><label>CCCD:</label><input type="number" id="mem-cccd"></div>
            <div class="form-group"><label>Họ tên Cha:</label><input type="text" id="mem-father"></div>
            <div class="form-group"><label>Họ tên Mẹ:</label><input type="text" id="mem-mother"></div>
            <div class="form-group"><label>Số hồ sơ cư trú:</label><input type="text" id="mem-fileno"></div>
            <div class="form-group"><label>Khu phố:</label><input type="text" id="mem-neighborhood"></div>
            <div class="form-group"><label>Tổ:</label><input type="text" id="mem-group"></div>
            <div class="form-group"><label>Tạm trú (Thông tin):</label><input type="text" id="mem-temp-res"></div>
            <div class="form-group"><label>Khai báo nơi ở hiện tại:</label><input type="text" id="mem-current-res"></div>
            <div class="form-group"><label>HKTT:</label><input type="text" id="mem-hktt"></div>
            <div class="form-group"><label>Nguyên quán:</label><input type="text" id="mem-nq"></div>
            <div class="form-group"><label>Tôn giáo:</label><input type="text" id="mem-tg"></div>
            <div class="form-group"><label>Dân tộc:</label><input type="text" id="mem-dt"></div>
            <div class="form-group"><label>Quan hệ với chủ hộ:</label><input type="text" id="mem-relation"></div>
            <div class="form-group"><label>SĐT:</label><input type="text" id="mem-phone"></div>
            <div class="form-group"><label>Nghề nghiệp:</label><input type="text" id="mem-job"></div>
            <div class="form-group"><label>Tiền án/sự:</label><input type="text" id="mem-crime"></div>
            <div class="form-group"><label>Ghi chú:</label><input type="text" id="mem-note"></div>
            <div class="form-group" style="grid-column: span 2">
                <label style="cursor: pointer; font-weight: bold; color: #c0392b;">
                    <input type="checkbox" id="mem-isHost" style="width: auto; transform: scale(1.5); margin-right: 10px;"> Là Chủ Hộ
                </label>
            </div>
        </div>
        <div style="margin-top:20px; text-align:right;">
            ${!arg1 ? `<button class="btn-info" onclick="${saveFunc}(true)">Lưu & Thêm người khác</button>` : ''}
            <button class="btn-success" onclick="${saveFunc}(${args})">Lưu & Hoàn tất</button>
        </div>
    `);
}

function getMemberData() {
    const name = document.getElementById('mem-name').value;
    if (!name) { alert("Tên không được để trống"); return null; }
    
    return {
        name,
        dob: document.getElementById('mem-dob').value,
        gender: document.getElementById('mem-gender').value,
        cccd: document.getElementById('mem-cccd').value,
        father: document.getElementById('mem-father').value,
        mother: document.getElementById('mem-mother').value,
        fileNo: document.getElementById('mem-fileno').value,
        neighborhood: document.getElementById('mem-neighborhood').value, 
        group: document.getElementById('mem-group').value, 
        tempRes: document.getElementById('mem-temp-res').value,
        currentRes: document.getElementById('mem-current-res').value,
        hktt: document.getElementById('mem-hktt').value,
        nguyenquan: document.getElementById('mem-nq').value,
        tongiao: document.getElementById('mem-tg').value,
        dantoc: document.getElementById('mem-dt').value,
        relation: document.getElementById('mem-relation').value,
        phone: document.getElementById('mem-phone').value,
        job: document.getElementById('mem-job').value,
        crime: document.getElementById('mem-crime').value,
        note: document.getElementById('mem-note').value,
        isHost: document.getElementById('mem-isHost').checked
    };
}

function saveMember(addMore) {
    const member = getMemberData();
    if(!member) return;

    if (member.isHost && tempHo.members.some(m => m.isHost)) return alert("Hộ này đã có chủ hộ rồi!");
    tempHo.members.push(member);

    if (addMore) {
        showAddMemberForm(); 
        alert("Đã thêm " + member.name);
    } else {
        if (!appData[tempCategory]) appData[tempCategory] = [];
        appData[tempCategory].push(tempHo);
        saveData();
        alert("Thêm hộ thành công!");
        closeModal();
    }
}

function processSaveMemberToExisting(cat, idx) {
    const member = getMemberData();
    if(!member) return;
    
    appData[cat][idx].members.push(member);
    saveData();
    alert("Đã thêm thành viên!");
    viewHouseholdDetail(cat, idx, true);
}

/* --- Views & Interaction --- */
function showViewResidence(isEditMode = false) {
    const options = RESIDENCE_TYPES.map(k => {
        const count = (appData[k] && appData[k].length) || 0;
        return `<option value="${k}">${k} (${count} hộ)</option>`;
    }).join('');

    openModal(`
        <h2>Chọn Danh Sách Cần Xem</h2>
        <div class="form-group">
            <select id="select-view-type" style="padding: 12px; width: 100%; font-size: 16px;">
                ${options}
            </select>
        </div>
        <button class="btn-success" style="width:100%" onclick="renderHouseholdList(document.getElementById('select-view-type').value, ${isEditMode})">
            Xem Danh Sách
        </button>
    `);
}

function showManageResidence() { showViewResidence(true); }

function renderHouseholdList(catName, isEditMode) {
    const list = appData[catName] || []; 
    if (!list.length) {
        return openModal(`
            <h2>${catName}</h2>
            <div style="text-align:center; padding: 30px; color: #666;">
                <p>Danh sách này hiện chưa có hộ nào.</p>
                <button class="btn-info" onclick="showAddHouseholdRoot()">+ Thêm Hộ Ngay</button>
            </div>
        `);
    }

    const rows = list.map((h, index) => {
        if (!h) return ''; 
        const host = (h.members && h.members.find(m => m && m.isHost)) || { name: "(Chưa có chủ hộ)" };
        return `
            <tr>
                <td>${h.id || 'N/A'}</td>
                <td>${host.name}</td>
                <td>${h.address || 'N/A'}</td>
                <td align="center">${h.members ? h.members.length : 0}</td>
                <td>
                    <button class="btn-info" onclick="viewHouseholdDetail('${catName}', ${index}, ${isEditMode})">Chi tiết</button>
                    ${isEditMode ? `<button class="btn-danger" onclick="deleteHousehold('${catName}', ${index})">Xóa</button>` : ''}
                </td>
            </tr>
        `;
    }).join('');

    openModal(`
        <h2>${catName} - Danh sách hộ</h2>
        <div style="margin-bottom: 10px;">
            <button class="btn-success" onclick="exportExcel('${catName}')">Xuất Excel mục này</button>
        </div>
        <table>
            <thead><tr><th>Mã hộ</th><th>Chủ hộ</th><th>Địa chỉ</th><th>Số TV</th><th>Thao tác</th></tr></thead>
            <tbody>${rows}</tbody>
            <tfoot><tr><td colspan="5" align="right">Tổng: <b>${list.length}</b> hộ</td></tr></tfoot>
        </table>
    `);
}

function viewHouseholdDetail(catName, hoIndex, isEditMode, fromSearch = false) {
    const ho = appData[catName][hoIndex];
    if(!ho || !ho.members) return alert("Dữ liệu hộ lỗi");

    // Nút quay lại thông minh (Nếu từ tìm kiếm vào Sửa hộ -> Back về tìm kiếm)
    const backAction = fromSearch ? `restoreSearchModal()` : `renderHouseholdList('${catName}', ${isEditMode})`;

    const rows = ho.members.map((m, i) => `
        <tr>
            <td>${m.name}</td><td>${m.dob}</td><td>${m.relation}</td><td>${m.neighborhood || ''}</td>
            <td>
                <button class="btn-info" style="font-size:12px" onclick="viewFullMemberInfo('${catName}', ${hoIndex}, ${i}, ${isEditMode}, false)">
                    ${isEditMode ? '✏️ Sửa' : '👁️ Xem'}
                </button>
                ${isEditMode ? `<button class="btn-danger" style="font-size:12px" onclick="deleteMember('${catName}', ${hoIndex}, ${i})">Xóa</button>` : ''}
            </td>
        </tr>
    `).join('');

    openModal(`
        <h3>Hộ: ${ho.id} - ${ho.address}</h3>
        <table><thead><tr><th>Tên</th><th>NS</th><th>Quan hệ</th><th>Khu phố</th><th>Thao tác</th></tr></thead><tbody>${rows}</tbody></table>
        <div style="margin-top:20px">
            ${isEditMode ? `<button class="btn-success" onclick="showAddMemberToExisting('${catName}', ${hoIndex})">➕ Thêm TV</button>` : ''}
            <button class="btn-info" onclick="${backAction}">⬅ Quay lại danh sách</button>
        </div>
    `);
}

function viewFullMemberInfo(cat, hIdx, mIdx, isEditMode, fromSearch = false) {
    const m = appData[cat][hIdx].members[mIdx];
    const ro = isEditMode ? "" : "readonly";
    const disabledCheck = isEditMode ? "" : "disabled";
    
    // Nếu từ Tìm kiếm BẤM TRỰC TIẾP VÀO THÀNH VIÊN -> Back về tìm kiếm
    const backAction = fromSearch ? `restoreSearchModal()` : `viewHouseholdDetail('${cat}', ${hIdx}, ${isEditMode})`;

    openModal(`
        <h2>Chi tiết: ${m.name}</h2>
        <div class="grid-2">
            <div class="form-group"><label>Họ tên:</label><input type="text" id="e-name" value="${m.name||''}" ${ro}></div>
            <div class="form-group"><label>Năm sinh:</label><input type="text" id="e-dob" value="${m.dob||''}" oninput="formatDobInput(event)" ${ro}></div>
            <div class="form-group"><label>Giới tính:</label>
                <select id="e-gender" ${disabledCheck}>
                    <option value="Nam" ${m.gender === 'Nam' ? 'selected' : ''}>Nam</option>
                    <option value="Nữ" ${m.gender === 'Nữ' ? 'selected' : ''}>Nữ</option>
                </select>
            </div>
            <div class="form-group"><label>CCCD:</label><input type="text" id="e-cccd" value="${m.cccd||''}" ${ro}></div>
            <div class="form-group"><label>Họ tên Cha:</label><input type="text" id="e-father" value="${m.father||''}" ${ro}></div>
            <div class="form-group"><label>Họ tên Mẹ:</label><input type="text" id="e-mother" value="${m.mother||''}" ${ro}></div>
            <div class="form-group"><label>Số hồ sơ:</label><input type="text" id="e-fileno" value="${m.fileNo||''}" ${ro}></div>
            <div class="form-group"><label>Khu phố:</label><input type="text" id="e-neighborhood" value="${m.neighborhood||''}" ${ro}></div>
            <div class="form-group"><label>Tổ:</label><input type="text" id="e-group" value="${m.group||''}" ${ro}></div>
            <div class="form-group"><label>Tạm trú:</label><input type="text" id="e-temp" value="${m.tempRes||''}" ${ro}></div>
            <div class="form-group"><label>Hiện tại:</label><input type="text" id="e-current" value="${m.currentRes||''}" ${ro}></div>
            <div class="form-group"><label>HKTT:</label><input type="text" id="e-hktt" value="${m.hktt||''}" ${ro}></div>
            <div class="form-group"><label>Nguyên quán:</label><input type="text" id="e-nq" value="${m.nguyenquan||''}" ${ro}></div>
            <div class="form-group"><label>Tôn giáo:</label><input type="text" id="e-tg" value="${m.tongiao||''}" ${ro}></div>
            <div class="form-group"><label>Dân tộc:</label><input type="text" id="e-dt" value="${m.dantoc||''}" ${ro}></div>
            <div class="form-group"><label>Quan hệ với chủ hộ:</label><input type="text" id="e-relation" value="${m.relation||''}" ${ro}></div>
            <div class="form-group"><label>SĐT:</label><input type="text" id="e-phone" value="${m.phone||''}" ${ro}></div>
            <div class="form-group"><label>Nghề nghiệp:</label><input type="text" id="e-job" value="${m.job||''}" ${ro}></div>
            <div class="form-group"><label>Tiền án/sự:</label><input type="text" id="e-crime" value="${m.crime||''}" ${ro}></div>
            <div class="form-group"><label>Ghi chú:</label><input type="text" id="e-note" value="${m.note||''}" ${ro}></div>
            <div class="form-group" style="grid-column: span 2">
                <label style="cursor: pointer; font-weight: bold; color: #c0392b;">
                    <input type="checkbox" id="e-isHost" ${m.isHost ? 'checked' : ''} ${disabledCheck} style="width: auto; transform: scale(1.5); margin-right: 10px;"> Là Chủ Hộ
                </label>
            </div>
        </div>
        <div style="margin-top:20px; text-align:right">
            <button class="btn-info" onclick="${backAction}">⬅ Quay lại</button>
            ${isEditMode ? `<button class="btn-success" onclick="saveFullInfo('${cat}', ${hIdx}, ${mIdx}, ${fromSearch})">Lưu thay đổi</button>`:''}
        </div>
    `);
}

function saveFullInfo(cat, hIdx, mIdx, fromSearch) {
    if (!confirm("Bạn có chắc chắn thay đổi thông tin không?")) return;

    const ho = appData[cat][hIdx];
    const m = ho.members[mIdx];
    const newIsHost = document.getElementById('e-isHost').checked;

    if (newIsHost && !m.isHost) {
        ho.members.forEach(member => member.isHost = false); // Xóa quyền người cũ
    }

    m.isHost = newIsHost;
    m.name = document.getElementById('e-name').value;
    m.dob = document.getElementById('e-dob').value;
    m.gender = document.getElementById('e-gender').value;
    m.cccd = document.getElementById('e-cccd').value;
    m.father = document.getElementById('e-father').value;
    m.mother = document.getElementById('e-mother').value;
    m.neighborhood = document.getElementById('e-neighborhood').value;
    m.group = document.getElementById('e-group').value;
    m.fileNo = document.getElementById('e-fileno').value;
    m.tempRes = document.getElementById('e-temp').value;
    m.currentRes = document.getElementById('e-current').value;
    m.hktt = document.getElementById('e-hktt').value;
    m.nguyenquan = document.getElementById('e-nq').value;
    m.tongiao = document.getElementById('e-tg').value;
    m.dantoc = document.getElementById('e-dt').value;
    m.relation = document.getElementById('e-relation').value;
    m.phone = document.getElementById('e-phone').value;
    m.job = document.getElementById('e-job').value;
    m.crime = document.getElementById('e-crime').value;
    m.note = document.getElementById('e-note').value;
    
    saveData();
    alert("Cập nhật thành công!");
    
    // Quay lại màn hình tương ứng
    if (fromSearch) {
        // Cần cập nhật lại dữ liệu cho biến currentSearchResults
        performSpecificSearch(currentSearchKey, true); 
    } else {
        viewHouseholdDetail(cat, hIdx, true);
    }
}

function deleteMember(kpName, hoIndex, memIndex) {
    if(confirm("Bạn có chắc muốn xóa thành viên này không?")) {
        appData[kpName][hoIndex].members.splice(memIndex, 1);
        saveData();
        viewHouseholdDetail(kpName, hoIndex, true);
    }
}

function deleteHousehold(kpName, index) {
    if(confirm("Bạn có chắc muốn xóa toàn bộ hộ này không?")) {
        appData[kpName].splice(index, 1);
        saveData();
        renderHouseholdList(kpName, true);
    }
}

/* --- Search & Filter System --- */
function showSearchOptions() {
    openModal(`
        <h2>Tìm Kiếm Tổng Quát</h2>
        <p>Chọn tiêu chí bạn muốn tìm kiếm:</p>
        <div style="display:grid; grid-template-columns: 1fr 1fr; gap:15px; margin-top:20px">
            <button class="btn-info" style="padding:20px" onclick="showSearchInput('name', 'Họ và tên')">👤 Họ và tên</button>
            <button class="btn-info" style="padding:20px" onclick="showSearchInput('cccd', 'Số CCCD')">🆔 Số CCCD</button>
            <button class="btn-info" style="padding:20px" onclick="showSearchInput('dob', 'Năm sinh')">📅 Năm sinh</button>
            <button class="btn-info" style="padding:20px" onclick="showSearchInput('gender', 'Giới tính')">⚧ Giới tính</button>
            <button class="btn-info" style="padding:20px" onclick="showSearchInput('group', 'Tổ')">🏘️ Tổ</button>
            <button class="btn-info" style="padding:20px" onclick="showSearchInput('neighborhood', 'Khu phố')">🏙️ Khu phố</button>
        </div>
    `);
}

function showSearchInput(fieldKey, fieldLabel) {
    currentSearchKey = fieldKey;
    currentSearchLabel = fieldLabel;
    currentSearchKeyword = ""; // Reset keyword khi mở form mới
    renderSearchBase();
}

function renderSearchBase() {
    openModal(`
        <h2>Tìm kiếm theo: ${currentSearchLabel}</h2>
        <div class="form-group">
            <input type="text" id="search-val" placeholder="Nhập ${currentSearchLabel} cần tìm..." value="${currentSearchKeyword}">
        </div>
        <button class="btn-success" onclick="performSpecificSearch('${currentSearchKey}')">🔍 Tìm kiếm ngay</button>
        <div id="search-results" style="margin-top:20px; border-top: 1px solid #ccc; padding-top:15px;"></div>
    `);
}

// Hàm phục hồi lại Modal khi bấm Quay lại
function restoreSearchModal() {
    renderSearchBase();
    if (currentSearchResults && currentSearchResults.length > 0) {
        renderSearchResultsUI(currentSearchResults);
    }
}

// Thêm cờ isSilent để chạy ngầm khi bấm Lưu từ màn hình chi tiết
function performSpecificSearch(key, isSilent = false) {
    const inputVal = document.getElementById('search-val');
    // Lấy giá trị input (nếu bấm tìm kiếm) hoặc lấy giá trị cũ (nếu chạy ngầm)
    const valText = inputVal ? inputVal.value.trim() : currentSearchKeyword;
    
    if (!isSilent) currentSearchKeyword = valText;
    const val = currentSearchKeyword.toLowerCase();

    if(!val && !isSilent) return alert("Vui lòng nhập nội dung cần tìm");

    currentSearchResults = [];

    Object.keys(appData).forEach(cat => {
        if (!appData[cat]) return;
        appData[cat].forEach((ho, hIdx) => {
            if (!ho || !ho.members) return; 
            const matchingMembers = ho.members.map((m, mIdx) => ({...m, originalMIdx: mIdx})).filter(m => {
                if (!m) return false;
                const memVal = m[key] ? m[key].toString().toLowerCase() : "";
                return memVal.includes(val);
            });

            if (matchingMembers.length > 0) {
                currentSearchResults.push({ category: cat, hoId: ho.id, address: ho.address, hIdx, matches: matchingMembers });
            }
        });
    });

    if (isSilent) {
        restoreSearchModal(); // Dựng lại màn hình sau khi update ngầm
    } else {
        renderSearchResultsUI(currentSearchResults);
    }
}

function renderSearchResultsUI(dataList) {
    const resDiv = document.getElementById('search-results');
    if (!resDiv) return;

    resDiv.innerHTML = `
        <div style="background: #f1f2f6; padding: 15px; border-radius: 8px; margin-bottom: 20px; border: 1px solid #ddd;">
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 10px;">
                <div>
                    <h3 style="margin:0; color: #2c3e50;">Kết quả TÌM KIẾM</h3>
                </div>
                <button class="btn-success" onclick="exportSearchResultsToExcel()">📤 Xuất Excel</button>
            </div>
            <div style="position: relative;">
                <input type="text" id="realtime-filter-input" placeholder="🔍 Lọc tiếp trong danh sách này..." oninput="filterSearchResultsRealTime(this.value)" style="width: 100%; padding: 10px 10px 10px 35px; border: 1px solid #3498db; border-radius: 5px;">
            </div>
        </div>
        <div id="results-list-container" style="max-height: 500px; overflow-y: auto;"></div>
    `;

    updateResultListOnly(dataList);
}

// VẼ GIAO DIỆN PHÂN Ô CHUYÊN NGHIỆP
function updateResultListOnly(dataList) {
    const container = document.getElementById('results-list-container');
    if (!container) return; 

    if (!dataList || dataList.length === 0) {
        container.innerHTML = `<div style="padding:20px; text-align:center; color:#666;">Không tìm thấy kết quả.</div>`;
        return;
    }

    // Nhóm kết quả theo Loại Hình Cư Trú
    const groupedByCategory = {};
    RESIDENCE_TYPES.forEach(type => groupedByCategory[type] = []);

    dataList.forEach(group => {
        if (groupedByCategory[group.category]) groupedByCategory[group.category].push(group);
    });

    let listHTML = "";

    // Lặp qua từng Thường Trú, Tạm Trú...
    RESIDENCE_TYPES.forEach(cat => {
        const hoList = groupedByCategory[cat];
        if (!hoList || hoList.length === 0) return;

        // Đếm số hộ trong loại hình này
        const catTotalHo = hoList.length;

        // THIẾT KẾ Ô LỚN THEO LOẠI HÌNH (Chỉ hiển thị số Hộ)
        listHTML += `
            <div style="margin-bottom: 30px; border: 2px solid #2980b9; border-radius: 8px; box-shadow: 0 4px 8px rgba(0,0,0,0.1);">
                <div style="background: #2980b9; color: white; padding: 12px 20px; font-size: 18px; font-weight: bold; text-transform: uppercase; display: flex; justify-content: space-between; align-items: center;">
                    <span>📂 ${cat}</span>
                    <span style="font-size:14px; background: rgba(0,0,0,0.2); padding: 5px 15px; border-radius: 20px;">
                        ${catTotalHo} Hộ
                    </span>
                </div>
                <div style="padding: 15px; background: #fdfdfd;">
        `;

        // Lặp qua từng Hộ
        hoList.forEach(ho => {
            if (!ho || !ho.matches) return;
            
            const soThanhVienTrongHo = ho.matches.length;
            
            // THIẾT KẾ HEADER CỦA HỘ (Hiển thị số lượng thành viên ở giữa)
            listHTML += `
                <div style="margin-bottom: 15px; border: 1px solid #bdc3c7; border-radius: 6px; overflow: hidden; background: white;">
                    <div style="background: #f1f2f6; padding: 10px 15px; border-bottom: 1px solid #bdc3c7; display:flex; justify-content:space-between; align-items:center;">
                        
                        <span style="font-weight: bold; color: #2c3e50; flex: 1;">
                            🏠 Hộ: ${ho.hoId || 'N/A'} - ${ho.address || 'N/A'}
                        </span>
                        
                        <span style="font-size: 13px; font-weight: bold; color: #d35400; background: #fdebd0; padding: 4px 12px; border-radius: 15px; margin-right: 15px; border: 1px solid #f39c12;">
                            🧑‍🤝‍🧑 ${soThanhVienTrongHo} thành viên
                        </span>

                        <button class="btn-success" style="padding: 5px 12px; font-size: 12px;" onclick="viewHouseholdDetail('${cat}', ${ho.hIdx}, true, true)">✏️ Sửa Hộ</button>
                    </div>
                    <div style="padding: 5px 15px;">
            `;

            // Lặp qua từng Thành viên
            ho.matches.forEach(m => {
                if (!m) return;
                listHTML += `
                    <div class="search-item" onclick="viewFullMemberInfo('${cat}', ${ho.hIdx}, ${m.originalMIdx}, true, true)" 
                         style="padding: 12px 0; border-bottom: 1px dashed #ddd; cursor: pointer; display: flex; justify-content: space-between; align-items: center;">
                        <div>
                            <div style="font-weight:bold; color:#2980b9; font-size: 15px;">
                                👤 ${m.name || 'Không tên'} <span style="color:#7f8c8d; font-size:13px; font-weight:normal">(${m.dob || '?'})</span>
                            </div>
                            <div style="font-size: 13px; color: #555; margin-top: 4px;">
                                ⚧ ${m.gender || '?'} | 🆔 ${m.cccd || '--'} | 💼 ${m.job || ''}
                            </div>
                        </div>
                        <button class="btn-info" style="padding: 4px 10px; font-size: 12px; pointer-events: none;">✏️ Sửa TV</button>
                    </div>
                `;
            });

            listHTML += `</div></div>`; // End Hộ
        });

        listHTML += `</div></div>`; // End Ô lớn
    });

    container.innerHTML = listHTML;
}

function filterSearchResultsRealTime(keyword) {
    const term = keyword.toLowerCase().trim();
    if (!term) return updateResultListOnly(currentSearchResults);

    const filteredGroups = currentSearchResults.map(group => {
        const filteredMembers = group.matches.filter(m => {
            if (!m) return false;
            const fullText = `${m.name} ${m.dob} ${m.cccd} ${m.job} ${m.phone} ${group.address} ${group.category} ${m.note} ${m.father} ${m.mother}`.toLowerCase();
            return fullText.includes(term);
        });
        return filteredMembers.length > 0 ? { ...group, matches: filteredMembers } : null;
    }).filter(group => group !== null);

    updateResultListOnly(filteredGroups);
}

/* --- Import/Export Operations --- */
function exportSearchResultsToExcel() {
    if (!currentSearchResults || currentSearchResults.length === 0) return alert("Không có dữ liệu để xuất");

    let flatData = [];
    currentSearchResults.forEach(group => {
        group.matches.forEach(m => {
            if(!m) return;
            flatData.push({
                "Loại hình": group.category,
                "Mã Hộ": group.hoId,
                "Địa chỉ": group.address,
                "Họ tên": m.name,
                "Ngày sinh": m.dob,
                "Giới tính": m.gender,
                "CCCD": m.cccd || "",
                "Cha": m.father || "",
                "Mẹ": m.mother || "",
                "Khu phố": m.neighborhood || "",
                "Tổ": m.group || "",
                "Ghi chú": m.note || ""
            });
        });
    });

    const ws = XLSX.utils.json_to_sheet(flatData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "KetQuaTimKiem");
    const timeStr = new Date().toISOString().slice(0,10);
    XLSX.writeFile(wb, `KetQua_${timeStr}.xlsx`);
}

function exportExcel(kpName) {
    let data = [];
    const list = kpName ? {[kpName]: appData[kpName]} : appData;

    Object.keys(list).forEach(kp => {
        if(!list[kp]) return;
        list[kp].forEach(ho => {
            ho.members.forEach(m => {
                data.push({
                    "Loại Cư Trú": kp,
                    "Mã Hộ": ho.id,
                    "Địa chỉ": ho.address,
                    "Họ Tên": m.name,
                    "Ngày sinh": m.dob,
                    "CCCD": m.cccd,
                    "Quan hệ": m.relation,
                    "Chức vụ": m.isHost ? "Chủ hộ" : "Thành viên"
                });
            });
        });
    });

    const ws = XLSX.utils.json_to_sheet(data);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "DanhSach");
    XLSX.writeFile(wb, kpName ? `DanhSach_${kpName}.xlsx` : "DanhSach_ToanPhuong.xlsx");
}

function exportJSON() {
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(appData));
    const now = new Date();
    const timeStr = `${now.getDate()}${now.getMonth()+1}_${now.getHours()}h${now.getMinutes()}`;
    const a = document.createElement('a');
    a.href = dataStr;
    a.download = `Backup_TamLong_${timeStr}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
}

function triggerImportJSON() {
    if(confirm("CẢNH BÁO: Việc nhập file JSON sẽ GHI ĐÈ toàn bộ dữ liệu hiện có. Tiếp tục?")) {
        document.getElementById('file-json').value = "";
        document.getElementById('file-json').click();
    }
}

function handleJSONImport(input) {
    const file = input.files[0];
    if(!file) return;

    const reader = new FileReader();
    reader.onload = function(e) {
        try {
            const parsedData = JSON.parse(e.target.result);
            if(typeof parsedData === 'object') {
                appData = parsedData;
                saveData(); 
                alert("Phục hồi dữ liệu thành công!");
                location.reload();
            } else {
                alert("File JSON không hợp lệ.");
            }
        } catch (err) {
            alert("Lỗi khi đọc file: " + err);
        }
    };
    reader.readAsText(file);
}

function triggerImportExcel() {
    document.getElementById('file-excel').value = "";
    document.getElementById('file-excel').click();
}

function handleExcelImport(input) {
    const file = input.files[0];
    if(!file) return;
    const reader = new FileReader();
    reader.onload = function(e) {
        try {
            const data = new Uint8Array(e.target.result);
            const workbook = XLSX.read(data, {type: 'array'});
            const rows = XLSX.utils.sheet_to_json(workbook.Sheets[workbook.SheetNames[0]], {header: 1});

            if(rows.length < 4) return alert("File Excel sai mẫu.");

            const rawMaHo = rows[0][2] || ""; 
            const rawDiaChi = rows[0][10] || rows[0][11] || "";
            const maHo = rawMaHo.split(":").pop().trim(); 
            const diaChi = rawDiaChi.split(":").pop().trim();
            if(!maHo) return alert("Không tìm thấy Mã số hộ.");

            let targetKP = diaChi.match(/Tạm trú/i) ? "Tạm trú" : "Thường trú"; 
            const members = [];

            for(let i = 3; i < rows.length; i++) {
                const row = rows[i];
                if(!row[1]) continue; 
                let dob = "", gender = "Nam";
                if(row[3]) { gender = "Nam"; dob = formatDate(row[3]); } 
                else if (row[4]) { gender = "Nữ"; dob = formatDate(row[4]); }

                members.push({
                    name: row[1], relation: row[2], dob, gender,
                    nguyenquan: row[5]||"", hktt: row[6]||"", cccd: row[7]||"",
                    dantoc: row[8]||"", tongiao: row[9]||"", job: row[10]||"",
                    crime: row[11]||"", phone: row[12]||"",
                    isHost: (row[2] && row[2].toLowerCase().includes("chủ hộ"))
                });
            }

            if(!appData[targetKP]) appData[targetKP] = [];
            appData[targetKP].push({ id: maHo, address: diaChi, members });
            saveData();
            alert(`Đã nhập hộ ${maHo} vào ${targetKP}`);
            location.reload();

        } catch (err) { alert("Lỗi import: " + err.message); }
    };
    reader.readAsArrayBuffer(file);
}

function formatDate(excelDate) {
    if(!excelDate) return "";
    if(typeof excelDate === 'string') return excelDate;
    const date = new Date((excelDate - (25567 + 2)) * 86400 * 1000);
    return `${date.getDate().toString().padStart(2, '0')}/${(date.getMonth() + 1).toString().padStart(2, '0')}/${date.getFullYear()}`;
}