////////////////////////////////////////////////////////////////////////////

// FileName StudentHTML.script.js: Student Javascript file for Cordova project

// Author : JRC
// Description : codegen


////////////////////////////////////////////////////////////////////////////


// used to upload files
var mFile = null;

function onBackPress() {

	document.addEventListener( "backbutton", onBackKeyDown, false );
}

function onBackKeyDown() {
	var studentScript = StudentScript.getInstance();
	// If a modal is open, let the script close it first
	if (typeof studentScript.onClickListBackButton === 'function') {
		studentScript.onClickListBackButton();
		return;
	}
	// Otherwise use double-back-to-exit
	if (typeof handleBackPress === 'function') handleBackPress();
}

// Wait for device API libraries to load
//
document.addEventListener( "deviceready", onDeviceReady, false );
// PWA/browser fallback: "deviceready" only fires inside Cordova's native shell.
// In a plain browser/PWA we fire the same handler once the DOM is ready.
document.addEventListener( "DOMContentLoaded", onDeviceReady, false );

// device APIs are available
//
function getAppMode(){

	// Use local database
	var mode = MODE_LOCAL_DB;

	// Use network database
	// var mode = MODE_NETWORK_DB;

	return mode;
}

function onDeviceReady() {

	// If any error occur then add the error details into the error log
	setErrorHandler( "Student" );

	$(".main-container").prepend( studentSearchBar );
	$(".main-container").prepend( studentHeader );

	$("#activity_title").text( "Student" );

	// Filter
	addFilter();

	if( getAppMode() == MODE_LOCAL_DB ){

		// Open local database : we should call it in every page. Can't keep globally
		openDatabase();
	}

	var studentScript = StudentScript.getInstance();

	studentScript.bindFormEventHandlers();

	// Hide Banner Ads
	// hideBanner();

	studentScript.onListDocumentReady();
}


// Callback after successful image file upload
function onFileUploadSuccess() {

	var studentScript = StudentScript.getInstance();

	if( mFile != null && mUploadedFiles.length == 0 ) {

		studentScript.uploadDocuments();
	}
	else {

		studentScript.onConfirmNetworkSaveData();
	}
}

function addFilter(){
	
	var filterParms = `
		<div class="filter-items filter-params" id="show_all_div">
			<h6 class="filter-items">All</h6>
		</div>
		<div class="filter-items filter-params" id="class_name_div" style="display:none">
			<h6 id="class_name" class="filter-items"></h6>
		</div>
		<div class="filter-items filter-params" id="institution_name_div" style="display:none">
			<h6 id="institution_name" class="filter-items"></h6>
		</div>
	`;
	
	$("#filter_params").prepend( filterParms );
}

// Header for html list
var studentHeader = `	<!-- header -->
<div class="header" data-theme="a" style="position: fixed;" id="header_id">
	<ul class="header-items">
		<!-- Back Button -->
		<li>
			<a href="#" onClick="onBackKeyDown();" class="header-icons-L">
			<i class="fas fa-angle-left"></i>
			</a>
		</li>
		<!-- /Back Button -->
		<!-- Page Heading -->
		<span class="heading-text" id="activity_title"></span>
		<!-- Page Heading -->
		<!-- Add Details Button -->
		<li id="btn_add" class="float-right">
			<a href="#" class="header-icons-L">
			<i class="fas fa-plus"></i>
			</a>
		</li>
		<!-- Add Details Button -->
		<!-- Refresh Button -->
		<li id="btn_refresh" class="float-right">
			<a href="#" class="header-icons-L">
			<i class="fas fa-redo-alt"></i>
			</a>
		</li>
		<!-- /Refresh Button -->
		
		<!-- Multi-select Menu Button -->
		<li class="float-right">
			<a href="#" id="btn_multiselect_option" class="header-icons-L" style="display: none;">
			<i class="fas fa-ellipsis-v"></i>
			</a>
		</li>
		<!-- /Multi-select Menu Button -->
		<!-- Select All Check Mark button -->
		<li class="float-right">
			<a href="#" id="btn_check_mark" class="header-icons-L" style="display: none;">
			<i class="fas fa-check"></i>
			</a>
		</li>
		<!-- /Select All Check Mark button -->
		<!-- Deselect All Uncheck Mark Button -->
		<li class="float-right">
			<a href="#" id="btn_un_check_mark" class="header-icons-L"
				style="display: none;">
			<i class="fas fa-times"></i>
			</a>
		</li>
		<!-- Deselect All Uncheck Mark Button -->
	</ul>
</div>
<!-- /header -->`;



// Search Bar for html list
var studentSearchBar = `	<!-- Search Bar-->
<div class="page-container" id="search_bar">
	<!-- Search Input -->
	<div class="form-group" style="margin: -8px;">
		<div class="input-group mb-4">
			<div class="input-group-prepend">
				<span class="input-group-text"><i class="fas fa-search"></i></span>
			</div>
			<input class="form-control" placeholder="Search" id="search" type="text">
		</div>
	</div>
	<!-- /Search Input -->
	<!-- Displaying number of Records in the list and filter parameters  -->
	<div class="row pt-2 mr-0 ml-0" style="width: 100%; max-height: 100px; min-height: max-content;">
		
		<div class="row" style="margin-left: 5px; margin-top: 3px; padding-bottom: 10px;">
			<!-- Displaying number of records -->
			<h5 id="records" style="padding-top: 2px;"></h5>
			<!-- /Displaying number of records -->			
			<!-- Filter Button -->
			<a id="filter_icon" onclick="" class="header-icons-L" style="margin-left: 5px; margin-right: 5px;">
			<i class="fa fa-filter"></i>
			</a>
			<!-- /Filter Button -->
			<!-- Filter Parameters -->
			<div id="filter_params" style="display: flex;">
			</div>
			<!-- /Filter Parameters -->
		</div>
		
	</div>
	<!-- /Displaying number of Records and filter parameters  -->
</div>
<!-- /Search Bar -->`;

var singleClickMenu = `	<!-- Single Click Menu -->
<div class="modal fade" id="modal_single_select" tabindex="-1" role="dialog" aria-labelledby="modal_single_select">
	<div class="modal-dialog modal-danger modal-dialog-centered modal-10" role="document">
		<div class="modal-content bg-white">
			<!-- Modal Header -->
			<div class="modal-header" style="border-bottom: solid; border-bottom-color: #dee2e6;">
				<h2 class="modal-title" id="modal_single_select_title" style="color: var(--app-theme-color);">Select an Option</h2>
				<button type="button" class="close" data-dismiss="modal" aria-label="Close">
				<span aria-hidden="true" style="color: black; font-size: xx-large;">&times;</span>
				</button>
			</div>
			<!-- /Modal Header -->
			<!-- Modal Body -->
			<div class="modal-body" style="padding-top: 5px;">
				<ul class="navbar-nav">
					<li class="nav-item" id="student_show_info">
						<a class="nav-link">
						<i class="fa fa-info-circle text-info"></i> Show Info
						</a>
					</li>
					<li class="nav-item" id="student_add">
						<a class=" nav-link active">
						<i class="fa fa-plus-square text-info"></i> Add New Student
						</a>
					</li>
					<li class="nav-item"  id="student_edit">
						<a class="nav-link">
						<i class="fa fa-edit text-info"></i> Edit Student
						</a>
					</li>
					<li class="nav-item" id="student_delete">
						<a class="nav-link">
						<i class="fa fa-trash-alt text-info"></i> Delete Student
						</a>
					</li>
				</ul>
			</div>
			<!-- /Modal Body -->
			<!-- Modal Footer -->
			<div class="modal-footer" style="justify-content: center; padding: 0.5rem;"></div>
			<!-- /Modal footer -->
		</div>
		<!-- /modal-content -->
	</div>
	<!-- /modal-dialog -->
</div>
<!-- /modal -->
<!-- /Single Click Menu -->`;

var multi_select_modal = `
<!-- Multi Select Menu -->
<div class="modal fade" id="modal_multiselect" tabindex="-1" role="dialog" aria-labelledby="modal_multiselect">
	<div class="modal-dialog modal-danger modal-dialog-centered modal-10" role="document">
		<div class="modal-content bg-white">
			<!-- Modal Header -->
			<div class="modal-header" style="border-bottom: solid; border-bottom-color: #dee2e6;">
				<h2 class="modal-title" id="modal_multiselect_title" style="color: var(--app-theme-color);">Bulk Actions</h2>
				<button type="button" class="close" data-dismiss="modal" aria-label="Close"> <span aria-hidden="true" style="color: black; font-size: xx-large;">&times;</span> </button>
			</div>
			<!-- /Modal Header -->
			<!-- Modal Body -->
			<div class="modal-body" style="padding-top: 5px;">
				<ul class="navbar-nav">
					<li class="nav-item" id="multi_delete">
						<a class="nav-link" style="cursor:pointer;"> <i class="fa fa-trash-alt text-danger"></i> Delete Selected</a>
					</li>
					<li class="nav-item" id="multi_bulk_export">
						<a class="nav-link" style="cursor:pointer;" onclick="if(window.BulkOps)BulkOps.bulkExport();"> <i class="fas fa-file-csv text-info"></i> Export to CSV</a>
					</li>
					<li class="nav-item" id="multi_bulk_category">
						<a class="nav-link" style="cursor:pointer;" onclick="if(window.BulkOps)BulkOps.bulkAssignCategory();"> <i class="fas fa-layer-group text-success"></i> Assign Class / Category</a>
					</li>
					<li class="nav-item" id="multi_share">
						<a class="nav-link" style="cursor:pointer;"> <i class="fas fa-share text-primary"></i> Share Student(s)</a>
					</li>
				</ul>
			</div>
			<!-- /Modal Body -->
			<!-- Modal Footer -->
			<div class="modal-footer" style="justify-content: center; padding: 0.5rem;"></div>
			<!-- /Modal Footer -->
		</div>
		<!-- /modal-content -->
	</div>
	<!-- /modal-dialog -->
</div>
<!-- /modal -->
<!-- Multi Select Menu -->`;


var photo_modal = `
<div class="modal fade" id="photo_select_modal" tabindex="-1" role="dialog" aria-labelledby="photo_select_modal">
	<div class="modal-dialog modal-danger modal-dialog-centered modal-10" role="document">
		<div class="modal-content bg-white">
			<div class="modal-header" style="border-bottom: solid; border-bottom-color: #dee2e6;">
				<h2 class="modal-title" id="photo_select_modal_title" style="color: var(--app-theme-color);">Select an option</h2>
				<button type="button" class="close" data-dismiss="modal" aria-label="Close"> <span aria-hidden="true" style="color: black; font-size: xx-large;">&times;</span> </button>
			</div>
			<div class="modal-body" style="padding-top: 5px;">
				<ul class="navbar-nav">
					<li class="nav-item">
						<a class=" nav-link active" id="gallery_photo"> <i class="fa fa-images text-danger"></i> Gallery </a>
					</li>
					<li class="nav-item">
						<a class="nav-link " id="camera_photo"> <i class="fa fa-camera text-primary"></i> Camera </a>
					</li>
				</ul>
			</div>
			<div class="modal-footer" style="justify-content: center; padding: 0.5rem;"></div>
		</div>
	</div>
</div>`;

var file_modal = `
<div class="modal fade" id="file_select_modal" tabindex="-1" role="dialog" aria-labelledby="file_select_modal">
	<div class="modal-dialog modal-danger modal-dialog-centered modal-10" role="document">
		<div class="modal-content bg-white">
			<div class="modal-header" style="border-bottom: solid; border-bottom-color: #dee2e6;">
				<h2 class="modal-title" id="file_select_modal_title" style="color: var(--app-theme-color);">Select an option</h2>
				<button type="button" class="close" data-dismiss="modal" aria-label="Close"> <span aria-hidden="true" style="color: black; font-size: xx-large;">&times;</span> </button>
			</div>
			<div class="modal-body" style="padding-top: 5px;">
				<ul class="navbar-nav">
					<li class="nav-item">
						<a class=" nav-link active" id="choose_file"> <i class="fa fa-images text-danger"></i> Choose File </a>
					</li>
				</ul>
			</div>
			<div class="modal-footer" style="justify-content: center; padding: 0.5rem;"></div>
		</div>
	</div>
</div>`;

var shareMenu = `	
<!-- Share Menu -->
<div class="modal fade" id="modal_share" tabindex="-1" role="dialog" aria-labelledby="modal_share">
	<div class="modal-dialog modal-danger modal-dialog-centered modal-10" role="document">
		<div class="modal-content bg-white">
			<!-- Modal Header -->
			<div class="modal-header" style="border-bottom: solid; border-bottom-color: #dee2e6;">
				<h2 class="modal-title" id="modal_share_title" style="color: var(--app-theme-color);">Share by</h2>
				<button type="button" class="close" data-dismiss="modal" aria-label="Close">
				<span aria-hidden="true" style="color: black; font-size: xx-large;">&times;</span>
				</button>
			</div>
			<!-- /Modal Header -->

			<!-- Modal Body -->

			<div class="modal-body" style="padding-top: 5px;">
				<ul class="navbar-nav">
					<li class="nav-item" id="share_email">
						<a class="nav-link " >
						<i class="far fa-envelope text-info"></i> Email
						</a>
					</li>
					<li class="nav-item" id="share_whatsapp">
						<a class=" nav-link active" >
						<i class="fab fa-whatsapp text-info"></i> WhatsApp
						</a>
					</li>
				</ul>
			</div>
			<!-- /Modal Body -->

			<!-- Modal Footer -->
			<div class="modal-footer" style="justify-content: center; padding: 0.5rem;"></div>
			<!-- /Modal footer -->

		</div><!-- /modal-content -->
	</div><!-- /modal-dialog -->
</div><!-- /modal -->
<!-- /Share Menu -->`;

// ============================================================
// v0.5.1 ADDITIONS
// ============================================================

// ----------------------------------------------------------
// 1. Fix: Student Info modal close (X) button
// ----------------------------------------------------------
document.addEventListener('DOMContentLoaded', function () {
  // The X button in #list_details uses Bootstrap's data-dismiss which can get
  // confused when stacked on top of modal_single_select. Bind it explicitly.
  var closeBtn = document.getElementById('list_details_close_btn');
  if (closeBtn) {
    closeBtn.addEventListener('click', function () {
      $('#list_details').modal('hide');
    });
  }
});

// ----------------------------------------------------------
// 2. Contact-action bitfield constants
//    Each bit controls one channel. Students can have any
//    combination (e.g. WhatsApp without a voice call number).
// ----------------------------------------------------------
var CONTACT_BIT = {
  CALL      : 1 << 0,   // 0b00000001 = 1
  SMS       : 1 << 1,   // 0b00000010 = 2
  WHATSAPP  : 1 << 2,   // 0b00000100 = 4
  TELEGRAM  : 1 << 3,   // 0b00001000 = 8
  EMAIL     : 1 << 4,   // 0b00010000 = 16
  FACEBOOK  : 1 << 5,   // 0b00100000 = 32
  INSTAGRAM : 1 << 6    // 0b01000000 = 64
};

// Default: enable all channels (all bits set).
// Change this value (e.g. store in settings) to restrict channels.
var CONTACT_FLAGS = 0x7F;   // all 7 bits on

/**
 * Build "Quick Action" buttons inside the Student Info modal.
 * Called by setPreview() in Student.script.js (we monkey-patch it below).
 *
 * @param {object} data  - the selected student data array
 */
function buildContactButtons(data) {
  var container = document.getElementById('contact_btns');
  var wrapper   = document.getElementById('contact_actions_div');
  if (!container || !wrapper) return;

  container.innerHTML = '';

  var mobile       = (data[window.INDEX && INDEX.MOBILE]          || '').trim();
  var telegram     = (data[window.INDEX && INDEX.TELEGRAM]        || '').trim();
  var email        = (data[window.INDEX && INDEX.EMAIL]           || '').trim();
  var parentMobile = (data[window.INDEX && INDEX.PARENT_MOBILE]   || '').trim();

  var buttons = [];

  // Helper: create one action button
  function makeBtn(icon, label, href, bgColor) {
    var a = document.createElement('a');
    a.href = href || '#';
    if (href && href !== '#') { a.target = '_blank'; a.rel = 'noopener noreferrer'; }
    a.style.cssText = [
      'display:inline-flex', 'align-items:center', 'gap:5px',
      'padding:7px 13px', 'border-radius:20px', 'text-decoration:none',
      'color:#fff', 'font-size:0.82rem', 'font-weight:600',
      'background:' + bgColor, 'box-shadow:0 2px 5px rgba(0,0,0,0.15)'
    ].join(';');
    a.innerHTML = '<i class="' + icon + '"></i>' + label;
    return a;
  }

  var f = CONTACT_FLAGS;

  // Phone Call — needs a real phone number
  if ((f & CONTACT_BIT.CALL) && mobile) {
    buttons.push(makeBtn('fas fa-phone', 'Call', 'tel:' + mobile, '#28a745'));
  }

  // SMS
  if ((f & CONTACT_BIT.SMS) && mobile) {
    buttons.push(makeBtn('fas fa-sms', 'SMS', 'sms:' + mobile, '#17a2b8'));
  }

  // WhatsApp — wa.me works even if no voice plan; uses the stored mobile
  if ((f & CONTACT_BIT.WHATSAPP) && mobile) {
    var waNum = mobile.replace(/\D/g, '');
    buttons.push(makeBtn('fab fa-whatsapp', 'WhatsApp', 'https://wa.me/' + waNum, '#25D366'));
  }

  // Telegram — the field can be a @username OR a phone number
  if ((f & CONTACT_BIT.TELEGRAM) && telegram) {
    var tgHref = telegram.startsWith('@')
      ? 'https://t.me/' + telegram.slice(1)
      : 'https://t.me/' + telegram.replace(/\D/g, '');
    buttons.push(makeBtn('fab fa-telegram-plane', 'Telegram', tgHref, '#0088cc'));
  }

  // Email
  if ((f & CONTACT_BIT.EMAIL) && email) {
    buttons.push(makeBtn('fas fa-envelope', 'Email', 'mailto:' + email, '#6f42c1'));
  }

  // Facebook — stored value is the profile username or URL
  if (f & CONTACT_BIT.FACEBOOK) {
    // We don't have a dedicated FB field yet; placeholder shown when field exists
    // (will be wired in when FB field is added to the form)
  }

  // Instagram — same note
  if (f & CONTACT_BIT.INSTAGRAM) {
    // placeholder for future IG field
  }

  // Parent call (secondary contact)
  if ((f & CONTACT_BIT.CALL) && parentMobile && parentMobile !== mobile) {
    buttons.push(makeBtn('fas fa-phone-square', 'Parent Call', 'tel:' + parentMobile, '#fd7e14'));
  }

  if (buttons.length > 0) {
    buttons.forEach(function(btn){ container.appendChild(btn); });
    wrapper.style.display = 'block';
  } else {
    wrapper.style.display = 'none';
  }
}

// ----------------------------------------------------------
// 3. Monkey-patch setPreview so contact buttons are built
//    every time the Student Info modal is populated.
//    Student.script.js defines setPreview inside a closure so
//    we intercept openListDetailsPopup (which is accessible on
//    the StudentScript singleton) via the 'shown.bs.modal' event.
// ----------------------------------------------------------
document.addEventListener('DOMContentLoaded', function () {
  $('#list_details').on('shown.bs.modal', function () {
    // At this point Student.script.js has already called setPreview()
    // and the labels are populated. We read them back to build buttons.
    var mobile       = ($('#lbl_mobile').text()       || '').trim();
    var parentMobile = ($('#lbl_parent_mobile').text() || '').trim();
    var telegram     = ($('#lbl_telegram').text()     || '').trim();
    var email        = ($('#lbl_email').text()        || '').trim();

    // Build a lightweight data proxy to reuse buildContactButtons
    var proxy = {};
    proxy[INDEX.MOBILE]        = mobile;
    proxy[INDEX.PARENT_MOBILE] = parentMobile;
    proxy[INDEX.TELEGRAM]      = telegram;
    proxy[INDEX.EMAIL]         = email;

    buildContactButtons(proxy);
  });
});

// ----------------------------------------------------------
// 4. Ensure search re-binds after each list refresh
//    (Student.script.js calls enableSearch once on load but
//    the #search input is injected dynamically via the
//    studentSearchBar template — this ensures it's always live)
// ----------------------------------------------------------
document.addEventListener('DOMContentLoaded', function () {
  // Debounced search on keyup — works even if the list reloads
  document.addEventListener('keyup', function(e) {
    if (e.target && e.target.id === 'search') {
      // delegate to the existing searchList via the bound handler
      // (already bound by Student.script.js; this is a safety fallback)
      $(e.target).trigger('keyup.studentSearch');
    }
  });
});
