// SHIM-FIXED-v4 - loadInstitutionList calls getListData
////////////////////////////////////////////////////////////////////////////

// FileName Student.script.js: Student Javascript file for Cordova project

// Author : JRC
// Description : codegen


////////////////////////////////////////////////////////////////////////////



var StudentScript = (function () {
	// Check whether the Multiple selection is active or not
	var mMultiSelect = false;

	// Manage List multiple selection
	var mMultiSelectedList = [];
	// Manage search list
	var mSearchList = [];

	// Instance stores a reference to the Singleton
	var instance;

	//Url
	var URL = "/StudentDataHandler";
	var URL_SUMMARY = "/SummaryList";
	var mJsonData = null; // JSON data used for Add/Edit
	var mSelectedIdList = []; // List of IDs of the selected items

	// We can Enable/Disable Multiple selection by using it
	// true: Enable multiple selection, false: Disable multiple selection 
	var mEnableMultiSelection = true;


	// Save the Filtered main list
	var mSelectedDataList = [];

	var mDoubleBackToExitPressedOnce = false;

	// Share using Email and WhatsApp
	var MODE_SHARE_EMAIL = 1;
	var MODE_SHARE_WHATSAPP = 2;

	var mShareMode = 0;		// email or whatsapp

	var mInfoIconClicked = false; // using that we can control single click and info button click
	var mEditIconClicked = false; // using that we can control single click and edit icon click

	var mImageClosed = false;	// Indicates whether the image is removed or not while updating
	var mFileClosed = false;	// Indicates whether the File is removed or not while updating
	var TABLE_NAME = "student";
	//--------------Table row index:-----------------

	var value = 0;

	var INDEX = {
		STUDENT_ID : value++,		// 1
		CLASS_ID : value++,		// 2
		NAME : value++,		// 3
		ROLL_NUMBER : value++,		// 4
		MOBILE : value++,		// 5
		EMAIL : value++,		// 6
		PARENT_MOBILE : value++,		// 7
		TELEGRAM : value++,		// 8
		PARENT_EMAIL : value++,		// 9
		INSTITUTION_ID : value++,		// 10		// 10
	};

	//--------------Summary row index:-----------------

	value = 0;

	var SUMMARY_INDEX = {
		STUDENT_ID : value++,		// 1
		CLASS_ID : value++,		// 2
		NAME : value++,		// 3
		ROLL_NUMBER : value++,		// 4
		MOBILE : value++,		// 5
		EMAIL : value++,		// 6
		PARENT_MOBILE : value++,		// 7
		TELEGRAM : value++,		// 8
		PARENT_EMAIL : value++,		// 9
		INSTITUTION_ID : value++,		// 10		// 10
	};

	//-------------Table Header Label----------------------

	var LABEL = {

		STUDENT_ID : "Student",
		CLASS_ID : "Class",
		NAME : "Name",
		ROLL_NUMBER : "Roll Number",
		MOBILE : "Mobile",
		EMAIL : "Email",
		PARENT_MOBILE : "Parent Mobile",
		TELEGRAM : "Telegram",
		PARENT_EMAIL : "Parent Email",
		INSTITUTION_ID : "Institution"
	};

	//-----------------------------Default values------------------------------------
	//// TODO: Assign group_lookup_id of Lookup forign keys
	var DEFAULT = {

		STUDENT_ID : 0,
		CLASS_ID : 0,
		NAME : "",
		ROLL_NUMBER : "",
		MOBILE : "",
		EMAIL : "",
		PARENT_MOBILE : "",
		TELEGRAM : "",
		PARENT_EMAIL : "",
		INSTITUTION_ID : 0
	};

	//-----------------------------Form Elements------------------------------------
	var FORM_FIELD = {

		STUDENT_ID : '#student_id',
		CLASS_ID : '#class_id',
		NAME : '#name',
		ROLL_NUMBER : '#roll_number',
		MOBILE : '#mobile',
		EMAIL : '#email',
		PARENT_MOBILE : '#parent_mobile',
		TELEGRAM : '#telegram',
		PARENT_EMAIL : '#parent_email',
		INSTITUTION_ID : '#institution_id',
		DOCUMENT_DIV : '#file_div',
		DOCUMENTS_PATH : '#file_id',
		PHOTO_DIV : '#image_div',
		PHOTO_PATH: '#image_id'

	};

	var FORM_FIELD_INFO = { 		// For Show Info Screen

		LBL_STUDENT_ID : '#lbl_student_id',
		LBL_CLASS_ID : '#lbl_class_id',
		LBL_NAME : '#lbl_name',
		LBL_ROLL_NUMBER : '#lbl_roll_number',
		LBL_MOBILE : '#lbl_mobile',
		LBL_EMAIL : '#lbl_email',
		LBL_PARENT_MOBILE : '#lbl_parent_mobile',
		LBL_TELEGRAM : '#lbl_telegram',
		LBL_PARENT_EMAIL : '#lbl_parent_email',
		LBL_INSTITUTION_ID : '#lbl_institution_id'
	};

	//-----------------------------JSON Key------------------------------------
	var JSON_KEY = {

		STUDENT_ID : "student_id",
		CLASS_ID : "class_id",
		NAME : "name",
		ROLL_NUMBER : "roll_number",
		MOBILE : "mobile",
		EMAIL : "email",
		PARENT_MOBILE : "parent_mobile",
		TELEGRAM : "telegram",
		PARENT_EMAIL : "parent_email",
		INSTITUTION_ID : "institution_id"
	};

	//-----------------------------SUMMARY JSON Key------------------------------------
	var SUMMARY_JSON_KEY = {

		STUDENT_ID : "student_id",
		CLASS_ID : "class_id",
		NAME : "name",
		ROLL_NUMBER : "roll_number",
		MOBILE : "mobile",
		EMAIL : "email",
		PARENT_MOBILE : "parent_mobile",
		TELEGRAM : "telegram",
		PARENT_EMAIL : "parent_email",
		INSTITUTION_ID : "institution_id"
	};

	//-----------------------------DB Table Fields------------------------------------
	var DB_FIELD = {

		STUDENT_ID : "student_id",
		CLASS_ID : "class_id",
		NAME : "name",
		ROLL_NUMBER : "roll_number",
		MOBILE : "mobile",
		EMAIL : "email",
		PARENT_MOBILE : "parent_mobile",
		TELEGRAM : "telegram",
		PARENT_EMAIL : "parent_email",
		INSTITUTION_ID : "institution_id"
	};
	//------------------------------SESSION OBJECT--------------------------------------
	var SESSION_OBJECT = {

		STUDENT_ID: "STUDENT_ID",
		ADD_EDIT_MODE: "ADD_EDIT_MODE",
		STUDENT_DATA: "STUDENT_DATA",
		STUDENT_SUMMARY_DATA: "STUDENT_SUMMARY_DATA",
		CLASS_LIST: "CLASS_LIST",
		CLASS_ID: "CLASS_ID",
		INSTITUTION_LIST: "INSTITUTION_LIST",
		INSTITUTION_ID: "INSTITUTION_ID"
	}

	function setClassListData( classList ){

		setStorageData( classList, SESSION_OBJECT.CLASS_LIST );
	}


	function setInstitutionListData( institutionList ){

		setStorageData( institutionList, SESSION_OBJECT.INSTITUTION_LIST );
	}

	// Clear all the data which used to store in the session on click backbutton and goback from the list
	function clearStorage(){

		clearSessionStorage( SESSION_OBJECT.ADD_EDIT_MODE );
		clearSessionStorage( SESSION_OBJECT.STUDENT_DATA );
		clearSessionStorage( SESSION_OBJECT.STUDENT_SUMMARY_DATA );

		clearSessionStorage( SESSION_OBJECT.STUDENT_ID );


		clearSessionStorage( SESSION_OBJECT.CLASS_LIST );
		clearSessionStorage( SESSION_OBJECT.CLASS_ID );


		clearSessionStorage( SESSION_OBJECT.INSTITUTION_LIST );
		clearSessionStorage( SESSION_OBJECT.INSTITUTION_ID );


	}

	// get Student data from the storage : we can retrieve data using the key which we used to store the data
	// getStorageData(SESSION_OBJECT.STUDENT_DATA)

	function getStorageData( key ) {
		// get data from global storage
		// Code for localStorage/sessionStorage.
		if( sessionStorage.getItem( key ) ) {
			var jsonString = sessionStorage.getItem( key );
			return JSON.parse( jsonString );
		}
		else {
			return null;
		}
	}

	// set Student data into the storage : we can set the data using a key and the same key we should use for retriving the data
	// setStorageData(jsonData, SESSION_OBJECT.STUDENT_DATA)
	function setStorageData( json, key ) {
		// set data from global storage
		// Code for localStorage/sessionStorage.
		if( sessionStorage.getItem( key ) ) {
			sessionStorage.removeItem( key );
			sessionStorage.setItem( key, JSON.stringify( json ) );
		}
		else {
			sessionStorage.setItem( key, JSON.stringify( json ) );
		}
	}

	function validateForm(){
		var bValid = true;
		var country_code = getOrgCountryCode(); //"+91"; // PUT in the Country code or fetch from DB or server 
		var noOfDigits = getOrgNoOfDigits();
		var fv = FormValidation;

		console.log('Enable the validation for this form');
/* Enable as per requirement */
		// bValid = bValid && fv.checkEmpty($(FORM_FIELD.STUDENT_ID), G_ERROR.MSG.empty_error+LABEL.STUDENT_ID);
		// bValid = bValid && fv.checkEmptySelect($(FORM_FIELD.CLASS_ID), G_ERROR.MSG.empty_error_selectbox+LABEL.CLASS_ID);
		// bValid = bValid && fv.checkEmpty($(FORM_FIELD.NAME), G_ERROR.MSG.empty_error+LABEL.NAME);
		// bValid = bValid && fv.checkEmpty($(FORM_FIELD.ROLL_NUMBER), G_ERROR.MSG.empty_error+LABEL.ROLL_NUMBER);
		// bValid = bValid && fv.checkEmpty($(FORM_FIELD.MOBILE), G_ERROR.MSG.empty_error+LABEL.MOBILE);
		// bValid = bValid && fv.validateMobileNo( $(FORM_FIELD.MOBILE), country_code, noOfDigits, /*LABEL.MOBILE+*/ G_ERROR.MSG.invalid_mobile_no);
		// bValid = bValid && fv.checkEmpty($(FORM_FIELD.EMAIL), G_ERROR.MSG.empty_error+LABEL.EMAIL);
		// bValid = bValid && fv.checkEmail($(FORM_FIELD.EMAIL), /*LABEL.EMAIL+*/ G_ERROR.MSG.invalid_emailid_error);
		// bValid = bValid && fv.checkEmpty($(FORM_FIELD.PARENT_MOBILE), G_ERROR.MSG.empty_error+LABEL.PARENT_MOBILE);
		// bValid = bValid && fv.validateMobileNo( $(FORM_FIELD.PARENT_MOBILE), country_code, noOfDigits, /*LABEL.PARENT_MOBILE+*/ G_ERROR.MSG.invalid_mobile_no);
		// bValid = bValid && fv.checkEmpty($(FORM_FIELD.TELEGRAM), G_ERROR.MSG.empty_error+LABEL.TELEGRAM);
		// bValid = bValid && fv.checkEmpty($(FORM_FIELD.PARENT_EMAIL), G_ERROR.MSG.empty_error+LABEL.PARENT_EMAIL);
		// bValid = bValid && fv.checkEmail($(FORM_FIELD.PARENT_EMAIL), /*LABEL.PARENT_EMAIL+*/ G_ERROR.MSG.invalid_emailid_error);
		// bValid = bValid && fv.checkEmptySelect($(FORM_FIELD.INSTITUTION_ID), G_ERROR.MSG.empty_error_selectbox+LABEL.INSTITUTION_ID);

		return bValid;
	}
	function setFormDefaults( studentId ) {
		$(FORM_FIELD.STUDENT_ID).val(studentId);
		var classList = getStorageData(SESSION_OBJECT.CLASS_LIST);
		setClassSelection( classList );
		$(FORM_FIELD.NAME).val(DEFAULT.NAME);
		$(FORM_FIELD.ROLL_NUMBER).val(DEFAULT.ROLL_NUMBER);
		$(FORM_FIELD.MOBILE).val(DEFAULT.MOBILE);
		$(FORM_FIELD.EMAIL).val(DEFAULT.EMAIL);
		$(FORM_FIELD.PARENT_MOBILE).val(DEFAULT.PARENT_MOBILE);
		$(FORM_FIELD.TELEGRAM).val(DEFAULT.TELEGRAM);
		$(FORM_FIELD.PARENT_EMAIL).val(DEFAULT.PARENT_EMAIL);
		var institutionList = getStorageData(SESSION_OBJECT.INSTITUTION_LIST);
		setInstitutionSelection( institutionList );
		enableSaveButton( false );

		$( FORM_FIELD.DOCUMENT_DIV ).hide();
		$( FORM_FIELD.DOCUMENTS_PATH ).text("");
		$( FORM_FIELD.PHOTO_DIV ).hide();
		$( FORM_FIELD.PHOTO_PATH ).removeAttr( 'src' );

		setTimeout( function(){ 

			var errorHandlerScript = ErrorHandlerScript.getInstance();
			errorHandlerScript.getAutoFillErrorData( "Student", parseErrorDataResponse );
		}, 1000 );
	}


	function parseErrorDataResponse( response ){

		var data = [];

		if( response.rows.length > 0 ){

			var i = 0;

			var errorJsonData = response.rows.item( i )[ ErrorHandlerScript.DB_FIELD.JSON_DATA ];

			var jsonData = JSON.parse( errorJsonData );

			populateFromLocalStorage( jsonData );
		}

		setStorageData( data, SESSION_OBJECT.STUDENT_ERROR_DATA );
	}
	function populateFromLocalStorage( data ){
		$( FORM_FIELD.STUDENT_ID ).val( data[ INDEX.STUDENT_ID ] );
		$( FORM_FIELD.CLASS_ID ).val( data[ INDEX.CLASS_ID ] ).change();
		$( FORM_FIELD.NAME ).val( data[ INDEX.NAME ] );
		$( FORM_FIELD.ROLL_NUMBER ).val( data[ INDEX.ROLL_NUMBER ] );
		$( FORM_FIELD.MOBILE ).val( data[ INDEX.MOBILE ] );
		$( FORM_FIELD.EMAIL ).val( data[ INDEX.EMAIL ] );
		$( FORM_FIELD.PARENT_MOBILE ).val( data[ INDEX.PARENT_MOBILE ] );
		$( FORM_FIELD.TELEGRAM ).val( data[ INDEX.TELEGRAM ] );
		$( FORM_FIELD.PARENT_EMAIL ).val( data[ INDEX.PARENT_EMAIL ] );
		$( FORM_FIELD.INSTITUTION_ID ).val( data[ INDEX.INSTITUTION_ID ] ).change();

		setDocsImages( data );

		// Enable save button after everything loads
		// Selection options are making the save button disabled so after loading all these we have to enable the save button
		setTimeout(function(){ enableSaveButton(true); }, 1000);

		hideLoader();
	}

	function onAddEditDocumentReady() {
		
		var mode = getAddEditMode();

		if( mode == INSERT_DATA ) { // Add

			popUpAddForm();
		} 
		else { // Edit

			getData();
		}

		$( '#save_data' ).off().on( 'click', function() {

			onClickSaveData();
		});

		$('#close_file_btn').off().on('click', function () {

			closeFileButton();
		});

		$( '#btn_document_path' ).off().on( 'click', function () {  // it is btn_document_path not document_path

			addFileModal();
		});

		$('#close_image_btn').off().on('click', function () {

			closeImageButton();
		});

		$('#btn_photo_path').off().on('click', function () {   // it is btn_photo_path not photo_path

			addPhotoModal();
		});


		$( '#add_edit_header_close' ).off().on( 'click', function() {

			 onAddEditClose();
				
		});

		$( '#add_edit_footer_close' ).off().on( 'click', function() {

			 onAddEditClose();
				
		});

		// Scroll the modal to top
		scrollEditDetailsPopup();
	}

	// For Add Edit Close Confirmation Popup
	function onAddEditClose(){

		if( SettingsScript.FEATURE.ADD_EDIT_CLOSE_CONFIRMATION == FEATURE_ENABLED ) {
				
			var title = "Confirmation";
			var message = "Do you want to Close?";
			showConfirmationAlert( message, confirmAddEditClose, title, buttonLabels ); 
		}
		else {

			closeEditDetailsPopup();
		}
	}

	function confirmAddEditClose( buttonIndex ) {
				
		if( buttonIndex == BUTTON_CANCEL ) { // Cancel alert dialog

		} 
		else if( buttonIndex == BUTTON_CONFIRM ) { // Confirm

			closeEditDetailsPopup();
		}
	}

	function popUpAddForm() {

		var appMode = getAppMode();

		if( appMode == MODE_NETWORK_DB ) {

			loadAddFormData( DEFAULT.STUDENT_ID );
		}
		else {

			getMaxId( loadAddFormData );
		}
	}

	function loadAddFormData( maxId ) {

		if( maxId == null ) {

			maxId = 1;
		}
		else{

			maxId += 1
		}

		setFormDefaults( maxId );
	}

	function popUpEditForm() {

		var data = getSelectedData();

		$(FORM_FIELD.STUDENT_ID).val(data[INDEX.STUDENT_ID]);
		var classList = getStorageData(SESSION_OBJECT.CLASS_LIST);
		setClassSelection( classList );
		$(FORM_FIELD.NAME).val(data[INDEX.NAME]);
		$(FORM_FIELD.ROLL_NUMBER).val(data[INDEX.ROLL_NUMBER]);
		$(FORM_FIELD.MOBILE).val(data[INDEX.MOBILE]);
		$(FORM_FIELD.EMAIL).val(data[INDEX.EMAIL]);
		$(FORM_FIELD.PARENT_MOBILE).val(data[INDEX.PARENT_MOBILE]);
		$(FORM_FIELD.TELEGRAM).val(data[INDEX.TELEGRAM]);
		$(FORM_FIELD.PARENT_EMAIL).val(data[INDEX.PARENT_EMAIL]);
		var institutionList = getStorageData(SESSION_OBJECT.INSTITUTION_LIST);
		setInstitutionSelection( institutionList );

		setDocsImages( data );

		enableSaveButton( false );
	}

	function setDocsImages( data ){


		var photoPath = data[ INDEX.PHOTO_PATH ];
		if( photoPath !== "" && photoPath !== null ) {

			$( FORM_FIELD.PHOTO_DIV ).show();
			$( FORM_FIELD.PHOTO_PATH ).attr( 'src', photoPath);
		}
		else{

			$( FORM_FIELD.PHOTO_DIV ).hide();
			$( FORM_FIELD.PHOTO_PATH ).removeAttr( 'src' );	
		}

		var docPath = data[ INDEX.DOCUMENT_PATH ];
		if( docPath.length > 0 && docPath !== null && docPath !== '' ) {

			var fileList = JSON.parse( docPath );
			var fileName = getUriFileName( fileList[ 0 ] );

			$( FORM_FIELD.DOCUMENT_DIV ).show();
			$( FORM_FIELD.DOCUMENTS_PATH ).text( fileName );
		}
		else{

			$( FORM_FIELD.DOCUMENT_DIV ).hide();
			$( FORM_FIELD.DOCUMENTS_PATH ).text( '' );
		}

	}

	function getFormDataAsJson( mode ) {
		var jsonData = {};
		jsonData[ JSON_KEY.STUDENT_ID ] = ( $(FORM_FIELD.STUDENT_ID).val() );
		jsonData[ JSON_KEY.CLASS_ID ] = ( $(FORM_FIELD.CLASS_ID).val() );
		jsonData[ JSON_KEY.NAME ] = ( $(FORM_FIELD.NAME).val() );
		jsonData[ JSON_KEY.ROLL_NUMBER ] = ( $(FORM_FIELD.ROLL_NUMBER).val() );
		jsonData[ JSON_KEY.MOBILE ] = ( $(FORM_FIELD.MOBILE).val() );
		jsonData[ JSON_KEY.EMAIL ] = ( $(FORM_FIELD.EMAIL).val() );
		jsonData[ JSON_KEY.PARENT_MOBILE ] = ( $(FORM_FIELD.PARENT_MOBILE).val() );
		jsonData[ JSON_KEY.TELEGRAM ] = ( $(FORM_FIELD.TELEGRAM).val() );
		jsonData[ JSON_KEY.PARENT_EMAIL ] = ( $(FORM_FIELD.PARENT_EMAIL).val() );
		jsonData[ JSON_KEY.INSTITUTION_ID ] = ( $(FORM_FIELD.INSTITUTION_ID).val() );

/*
		// used for file upload
		jsonData[ "organization_short_name" ] = getOrgShortName();
*/


		if( mode == UPDATE_DATA ) { // Edit/Update

			var data = getSelectedData();

			jsonData[ JSON_KEY.STUDENT_ID ] = data[ INDEX.STUDENT_ID ];
			jsonData[ JSON_KEY.CLASS_ID ] = data[ INDEX.CLASS_ID ];
			jsonData[ JSON_KEY.NAME ] = data[ INDEX.NAME ];
			jsonData[ JSON_KEY.ROLL_NUMBER ] = data[ INDEX.ROLL_NUMBER ];
			jsonData[ JSON_KEY.MOBILE ] = data[ INDEX.MOBILE ];
			jsonData[ JSON_KEY.EMAIL ] = data[ INDEX.EMAIL ];
			jsonData[ JSON_KEY.PARENT_MOBILE ] = data[ INDEX.PARENT_MOBILE ];
			jsonData[ JSON_KEY.TELEGRAM ] = data[ INDEX.TELEGRAM ];
			jsonData[ JSON_KEY.PARENT_EMAIL ] = data[ INDEX.PARENT_EMAIL ];
			jsonData[ JSON_KEY.INSTITUTION_ID ] = data[ INDEX.INSTITUTION_ID ];

		}

		if( mUploadedImage.length > 0 ) {

			jsonData[ JSON_KEY.PHOTO_PATH ] = mUploadedImage[ 0 ];
		}
		
		mUploadedImage = [];
		mFileList = [];
		mImageClosed = false;

		if( mUploadedFiles.length > 0 ) {

			jsonData[ JSON_KEY.DOCUMENT_PATH ] = mUploadedFiles;
		}

		mUploadedFiles = [];		
		mFile = null;
		mFileClosed = false;

		console.log( "getFormDataAsJson: " + JSON.stringify( jsonData ) );
		return jsonData;
	}

	function getFormDataAsArray( mode ) {

		var arrayData = [];
		arrayData[ INDEX.STUDENT_ID ] = ( $( FORM_FIELD.STUDENT_ID ).val() );
		arrayData[ INDEX.CLASS_ID ] = ( $( FORM_FIELD.CLASS_ID ).val() );
		arrayData[ INDEX.NAME ] = ( $( FORM_FIELD.NAME ).val() );
		arrayData[ INDEX.ROLL_NUMBER ] = ( $( FORM_FIELD.ROLL_NUMBER ).val() );
		arrayData[ INDEX.MOBILE ] = ( $( FORM_FIELD.MOBILE ).val() );
		arrayData[ INDEX.EMAIL ] = ( $( FORM_FIELD.EMAIL ).val() );
		arrayData[ INDEX.PARENT_MOBILE ] = ( $( FORM_FIELD.PARENT_MOBILE ).val() );
		arrayData[ INDEX.TELEGRAM ] = ( $( FORM_FIELD.TELEGRAM ).val() );
		arrayData[ INDEX.PARENT_EMAIL ] = ( $( FORM_FIELD.PARENT_EMAIL ).val() );
		arrayData[ INDEX.INSTITUTION_ID ] = ( $( FORM_FIELD.INSTITUTION_ID ).val() );

		if( mode == UPDATE_DATA ) { // Edit/Update

			var data = getSelectedData();

			arrayData[ INDEX.STUDENT_ID ] = data[ INDEX.STUDENT_ID ];
			arrayData[ INDEX.CLASS_ID ] = data[ INDEX.CLASS_ID ];
			arrayData[ INDEX.NAME ] = data[ INDEX.NAME ];
			arrayData[ INDEX.ROLL_NUMBER ] = data[ INDEX.ROLL_NUMBER ];
			arrayData[ INDEX.MOBILE ] = data[ INDEX.MOBILE ];
			arrayData[ INDEX.EMAIL ] = data[ INDEX.EMAIL ];
			arrayData[ INDEX.PARENT_MOBILE ] = data[ INDEX.PARENT_MOBILE ];
			arrayData[ INDEX.TELEGRAM ] = data[ INDEX.TELEGRAM ];
			arrayData[ INDEX.PARENT_EMAIL ] = data[ INDEX.PARENT_EMAIL ];
			arrayData[ INDEX.INSTITUTION_ID ] = data[ INDEX.INSTITUTION_ID ];

		}

		if( mFileList.length > 0 ) {

			arrayData[ INDEX.PHOTO_PATH ] = mFileList[ 0 ];
		}
		
		mFileList = [];

		mUploadedImage = [];
		mImageClosed = false;

		if( mFile != null ) {

			window.FilePath.resolveNativePath( mFile.uri, successNative, failNative );

			function failNative( e ) {
				
				console.error( 'ResolveNativePath: Error for ' + mFile.uri );

			}

			function successNative( finalPath ) {

				var fileList = [];
				fileList[ 0 ] = finalPath;
				arrayData[ INDEX.DOCUMENT_PATH ] = JSON.stringify( fileList );
			}
		}
	
		mFile = null;

		mUploadedFiles = [];
		mFileClosed = false;

		
		console.log( "getFormDataArray: " + arrayData );
		return arrayData;
	}
	function onConfirmNetworkSaveData() {

		var mode = getAddEditMode();

		mJsonData = getFormDataAsJson( mode );

		var inData = JSON.stringify( mJsonData );

		var url = getServerUrl() + ROOT_URL + URL, TYPE = '';

		switch( mode ) {
			case INSERT_DATA:
				TYPE = "POST";
				break;
			case UPDATE_DATA:
				TYPE = "PUT";
				break;

			default:
				return false;
		}

		serverInsertUpdate( url, TYPE, inData, mode, parseInsertUpdateResponse, onErrorInsertUpdate );
	}
	function onConfirmDbSaveData() {

		var mode = getAddEditMode();

		mJsonData = getFormDataAsArray( mode );

		switch( mode ) {
			case INSERT_DATA:

				var query = getInsertQuery();
				insert( query, mJsonData, mode, parseInsertUpdateResponse );
				break;

			case UPDATE_DATA:

				var query = getUpdateQuery();
				update( query, mJsonData, mode, parseInsertUpdateResponse );
				break;

			default:

				console.log( "Invalid mode passed to saveFormDataInsertDb, mode = " + mode );
				return false;
		}
	}


	function onErrorInsertUpdate(url, jsonData, description, logData, flag){

		var errorHandlerScript = ErrorHandlerScript.getInstance();
		errorHandlerScript.saveErrorData( "Student", url, jsonData, description, logData, flag, parseSaveErrorDataResponse );
	}

	function parseSaveErrorDataResponse( response, mode ) {

		var message = "Failed to connect to " + APP_NAME + " server.\nPlease check your internet connection and try to save the data again.";
		showAlertDialog( message, gotoLogin, title, buttonStr );
	}

	function saveFormData( buttonIndex ) { //pass create table as additional param

		if( buttonIndex == BUTTON_CANCEL ) { // Cancel alert dialog
			// To do Something
		} 
		else if( buttonIndex == BUTTON_CONFIRM ) { // Confirm

			onConfirmSaveFormData();
		}
	}

	function onConfirmSaveFormData() {

		if( getAppMode() == MODE_NETWORK_DB ) {

			saveNetworkFormData();
		}
		else {

			saveDbFormData();
		}
	}
	function saveDbFormData() {

		showLoader( "Please wait…", "Fetching data…" );

		onConfirmDbSaveData();
	}
	function saveNetworkFormData() {

		if( mFileList.length == 0 && mFile == null ) {

			showLoader( "Please wait…", "Fetching data…" );
			onConfirmNetworkSaveData();
		}
		else {

			if( mFileList.length > 0 ) { // File selected

				var fileName = "IMG_" + new Date().getTime() + ".jpg";
				var mediaType = "image/jpeg";

				var imageUri = mFileList[0]; // First image data

				uploadFile( fileName, mediaType, imageUri, onFileUploadSuccess, TYPE_UPLOAD_IMAGE );		
			}
			else {

				uploadDocuments();
			}
	
		}
	}
	function uploadDocuments(){

		window.FilePath.resolveNativePath( mFile.uri, successNative, failNative );

		function failNative(e) {
		  console.error( 'ResolveNativePath: Error for ' + mFile.uri );
		}
	
		function successNative( finalPath ) {
	
		  console.log( finalPath );
		  uploadFile( mFile.name, mFile.mediaType, finalPath, onFileUploadSuccess, TYPE_UPLOAD_FILES );
		}
	}
	function deleteRows( deleteDataArray ) {

		if( getAppMode() == MODE_NETWORK_DB ){

			var deleteIds = deleteDataArray.join();
			var jsonData = {
				"student_id": deleteIds // ADD ANY OTHER CONDITION (IF ANY)
			};

			var inData = JSON.stringify( jsonData );
			
			console.log( "deleteRows: " + inData );

			var url = getServerUrl() + ROOT_URL + URL;

			var type = "DELETE";

			onDelete( url, type, inData, parseDeleteResponse, onErrorDeleteData );
		}
		else{

			var query = "DELETE FROM " + TABLE_NAME + " WHERE " + DB_FIELD.STUDENT_ID;
			
			var idStr = "";
			for( var i = 0; i < deleteDataArray.length; i++ ) {

				if( i == 0 ) {

					idStr = "?";
				} 
				else {

					idStr += ", ?";
				}
			}
			
			query += " IN (" + idStr + ")";

			removeItem( query, deleteDataArray, parseDeleteResponse );
		}
	}
	function onErrorDeleteData( url, jsonData, description, logData, flag ){

		var errorHandlerScript = ErrorHandlerScript.getInstance();
		errorHandlerScript.saveErrorData( "Student", url, jsonData, description, logData, flag, null );
	}

	function parseDbFormDataResponse( response ) {

		var dataList = [];

		var i = 0;

		var data = [];
		data[ INDEX.STUDENT_ID ] = response.rows.item( i )[ DB_FIELD.STUDENT_ID ];
		data[ INDEX.CLASS_ID ] = response.rows.item( i )[ DB_FIELD.CLASS_ID ];
		data[ INDEX.NAME ] = response.rows.item( i )[ DB_FIELD.NAME ];
		data[ INDEX.ROLL_NUMBER ] = response.rows.item( i )[ DB_FIELD.ROLL_NUMBER ];
		data[ INDEX.MOBILE ] = response.rows.item( i )[ DB_FIELD.MOBILE ];
		data[ INDEX.EMAIL ] = response.rows.item( i )[ DB_FIELD.EMAIL ];
		data[ INDEX.PARENT_MOBILE ] = response.rows.item( i )[ DB_FIELD.PARENT_MOBILE ];
		data[ INDEX.TELEGRAM ] = response.rows.item( i )[ DB_FIELD.TELEGRAM ];
		data[ INDEX.PARENT_EMAIL ] = response.rows.item( i )[ DB_FIELD.PARENT_EMAIL ];
		data[ INDEX.INSTITUTION_ID ] = response.rows.item( i )[ DB_FIELD.INSTITUTION_ID ];
		dataList[ i ] = data;

		parseFormDataResponse( dataList );
	}


	function parseFormDataResponse( studentList ) {

		setStorageData( studentList, SESSION_OBJECT.STUDENT_DATA );

		hideLoader();

		popUpEditForm();
	}

	// fetch data using 'summary' API and is used for Edit
	function fetchNetworkListData( option ) {

		var sessionId = getSessionId();

		var organizationId = getOrganizationId();

		var appMode = MODE_CORDOVA_APP; // mode = 2 : CordovaApp, mode = 1 : webapp

		var url = getServerUrl() + ROOT_URL + URL + URL_SELECT /*URL_SUMMARY*/ + "?organization_id=" + organizationId + "&mode="+ appMode +"&s_id=" + sessionId;

		fetchDataFromServer( url, option.callback, onErrorFetchData );
	}


	// fetch data using 'select' API and is used for Edit
	function fetchNetworkData( option ) {

		var sessionId = getSessionId();

		var organizationId = getOrganizationId();

		var id = getSelectedId();

		var url = getServerUrl() + ROOT_URL + URL + URL_SELECT + "?organization_id=" + organizationId + "&student_id="+ id +"&s_id=" + sessionId;

		fetchDataFromServer( url, option.callback, onErrorFetchData );
	}
	function setClassSelection( classList ) {

		var mode = getAddEditMode();

		var selectedId = DEFAULT.CLASS_ID;
		if( mode == UPDATE_DATA ) { // Edit

			var data = getSelectedData();	
			selectedId = data[ INDEX.CLASS_ID ];
		}
		else if( mode == INSERT_DATA ) {

			// Fetch id from the localstorage which previously selected
			selectedId = DEFAULT.CLASS_ID; //getSelectedDropdownId( LOCAL_OBJECT.CLASS_ID );
		}

		var classScript = ClassScript.getInstance();
		classScript.populateSelection( classList, FORM_FIELD.CLASS_ID, selectedId );
		enableSaveButton( false );
	}

	function setInstitutionSelection( institutionList ) {

		var mode = getAddEditMode();

		var selectedId = DEFAULT.INSTITUTION_ID;
		if( mode == UPDATE_DATA ) { // Edit

			var data = getSelectedData();	
			selectedId = data[ INDEX.INSTITUTION_ID ];
		}
		else if( mode == INSERT_DATA ) {

			// Fetch id from the localstorage which previously selected
			selectedId = DEFAULT.INSTITUTION_ID; //getSelectedDropdownId( LOCAL_OBJECT.INSTITUTION_ID );
		}

		var institutionScript = InstitutionScript.getInstance();
		institutionScript.populateSelection( institutionList, FORM_FIELD.INSTITUTION_ID, selectedId );
		enableSaveButton( false );
	}

	function getSelectedDropdownId( key ) {
		
		var selectedId = 0;
		if( localStorage.getItem( key ) != null ) {

			selectedId = localStorage.getItem( key );
		}

		return selectedId;
	}

	// fetch data from local db and is used for Edit
	function fetchDbListData( option ) {

		var query = "SELECT * FROM " + TABLE_NAME;
		select( query, option.callback );
	}

	// fetch data from local db and is used for Edit
	function fetchDbData( option ) {

		var query = "SELECT * FROM " + TABLE_NAME + " WHERE " + DB_FIELD.STUDENT_ID + "=" + getSelectedId();
		select( query, option.callback );
	}

	// get data for Edit
	function getData() {

		if( getAppMode() == MODE_NETWORK_DB ) {

			fetchNetworkData({
				callback: parseFormDataResponse
			});
		}
		else {

			fetchDbData({
				callback: parseDbFormDataResponse
			});
		}
	}

	// get Summary Data for List
	function getListData() {

		if( getAppMode() == MODE_NETWORK_DB ) {

			fetchNetworkListData({
				callback: parseListResponse
			});
		}
		else {

			fetchDbListData({
				callback: parseDbListResponse
			});						
		}
	}

	function listenersSingleClickModal() {

		$( '#student_show_info' ).off().on( 'click', function() {

			closeSelectMenu();
			if( !requireLogin() ) return;
			openListDetailsPopup();
			onInfoViewDocumentReady();
		});

		if( checkRolePermission( SOFTWARE_FEATURE_CONST.ADD_STUDENT ) == true ) {

			$( '#student_add' ).off().on( 'click', function() {

				closeSelectMenu();
				onClickAdd();
			});
		}
		else {

			$( "#student_add" ).hide();
		}

		if( checkRolePermission( SOFTWARE_FEATURE_CONST.EDIT_STUDENT ) == true ) {

			$( '#student_edit' ).off().on( 'click', function() {

				closeSelectMenu();
				onClickEdit();
			});
		}
		else {
		
			$( '#student_edit' ).hide();
		}


		if( checkRolePermission( SOFTWARE_FEATURE_CONST.DELETE_STUDENT ) == true ){

			$( '#student_delete' ).off().on( 'click', function() {

				closeSelectMenu();
				onClickDelete();
			});
		}
		else {
		
			$( '#student_delete' ).hide();
		}
		if( checkRolePermission( SOFTWARE_FEATURE_CONST.SHARE_STUDENT ) == true ){

			$( '#student_share' ).off().on( 'click', function() {

				closeSelectMenu();
				openShareMenu();
			});
		}
		else {
		
			$( '#student_share' ).hide();
		}

		$( '#share_email' ).off().on( 'click', function() {

			mShareMode = MODE_SHARE_EMAIL;

			closeShareMenu();
			onClickShare();
		});

		$( '#share_whatsapp' ).off().on( 'click', function() {

			mShareMode = MODE_SHARE_WHATSAPP;

			closeShareMenu();
			onClickShare();
		});
	}

	function listenersPhotoModal() {

		$( '#gallery_photo' ).off().on( 'click', function() {

			closePhotoMenuPopup();

			var script = StudentScript.getInstance();
			openGallery( script.setSelectedPhoto );
		});

		$( '#camera_photo' ).off().on('click', function() {

			closePhotoMenuPopup();

			var script = StudentScript.getInstance();
			openCamera( script.setSelectedPhoto );
		});
	}

	function listenersFileModal(){

		$( '#choose_file' ).off().on( 'click' , function() {

			closeFileMenuPopup();

			(async () => {
				mFile = await chooser.getFile();
				// console.log(file ? file.name : 'canceled');
				// console.log(file ? file.uri : 'canceled');
				// console.log(file ? file.mediaType : 'canceled');

				$( FORM_FIELD.DOCUMENT_DIV ).show();
				enableSaveButton( true );
				$( FORM_FIELD.DOCUMENTS_PATH ).text( mFile.name );
				
			})();
		});
	}



	function listenersMultiSelect() {
		
		// START - Multiple select menu options
		if( checkRolePermission( SOFTWARE_FEATURE_CONST.DELETE_STUDENT ) == true ) {

			$( '#multi_delete' ).off().on( 'click', function() {

				onClickMultiRowDelete();
			});
		}
		else {
		
			$( '#multi_delete' ).hide();
		}

		if( checkRolePermission( SOFTWARE_FEATURE_CONST.SHARE_STUDENT ) == true ) {

			$( '#multi_share' ).off().on( 'click', function() {

				closeMultiSelectMenu();
				openShareMenu();
			});
		}
		else {
		
			$( '#multi_share' ).hide();
		}

		$( '#share_email' ).off().on( 'click', function() {

			mShareMode = MODE_SHARE_EMAIL;

			closeShareMenu();
			onClickShare();
		});

		$( '#share_whatsapp' ).off().on( 'click', function() {

			mShareMode = MODE_SHARE_WHATSAPP;

			closeShareMenu();
			onClickShare();
		});


		$( '#multi_option_2' ).on( 'click', function() {

			onClickMultiOption2();
		});
		// Multiple select menu options

		// check mark: select all
		$( "#btn_check_mark" ).off().on( "click", function() {

			onClickSelectAll();
		});

		// un-check mark: deselect
		$( "#btn_un_check_mark" ).off().on( "click", function() {

			resetMultiSelection();
		});

		// open the options for multiple selection
		$( "#btn_multiselect_option" ).off().on( "click", function() {

			openMultiSelectOptions();
		});
	}

	function addSingleSelectModal( obj ) {

		var checkVisibility = document.getElementById( "modal_single_select" );

		if( checkVisibility != null ) {
			

		}
		else { 
			$( ".main-container" ).append( singleClickMenu );
		}


		onClickListItem ($(obj) );
		listenersSingleClickModal();
	}

	function addMultiSelectModal() {

		var checkVisibility = document.getElementById( "modal_multiselect" );

		if( checkVisibility != null ) {
			
			
		}
		else { 
			$( ".main-container" ).append( multi_select_modal );
		}

		listenersMultiSelect();
	}

	function addPhotoModal() {

		var checkVisibility = document.getElementById( "photo_select_modal" );

		if( checkVisibility != null ) {
			

		}
		else { 
			$( ".main-container" ).append( photo_modal );
		}
		openPhotoMenuPopup();
		listenersPhotoModal();
	}


	function addFileModal() {

		var checkVisibility = document.getElementById( 'file_select_modal' );

		if( checkVisibility != null ) {
			

		}
		else { 
			$( '.main-container' ).append( file_modal );
		}

		openFileMenuPopup();
		listenersFileModal();
	}
	function onListDocumentReady() {

		if( getAppMode() == MODE_LOCAL_DB ) {

			createTableStudent( null );
		}

		clearSearch();

		showLoader( "Please wait…", "Fetching data…" );

		// Fetching the fields like City, State, Country, Role, Organization and Lookup list data to populate it in the Filter and other selections. 
		// We will load it from the Cache(Local storage). After laoding all the list we will get the List(getListData) and set data to list view
		onLoadCacheManager();


		// Enable List Search
		var mode = MODE_SEARCH_ON_KEYUP;
		// var mode = MODE_SEARCH_ON_ICON_CLICK;
		
		enableSearch( mode );

		$( "#list_id" ).on( "click", "ul", function( event ) {

			addSingleSelectModal( this );
		});

		if( checkRolePermission( SOFTWARE_FEATURE_CONST.ADD_STUDENT ) == true ) {

			$( "#btn_add" ).off().on( "click", function() {

				onClickAdd();
			});
		}
		else {

			$( "#btn_add" ).hide();
		}

		$( "#btn_refresh" ).off().on( "click", function() {

			onClickRefresh();
		});

		//--------- START - FILTER --------------
		$('#filter_icon').off().on( "click", function() {
	
			showFilter();
		});

		$('#filter_params').off().on( "click", function() {

			showFilter();
		});

		$('#btn_filter').off().on( "click", function() {

			doFilterStudentList();
		});
		//--------- END - FILTER ----------------

		//----------Multiple selection related operations---------

		$( "#list_id" ).on( "taphold", "ul", function (event) {

			if( mEnableMultiSelection == true ) { //Enabled multiple selection
				
				onTapHold( $(this) );
				listenersMultiSelect();
			}
		});
	}

	function onLoadCacheManager() {

		loadClassList();
	}

	function loadClassList() {

		var cacheManagerScript = CacheManagerScript.getInstance();
		cacheManagerScript.loadCacheMangerList( CacheManagerScript.LOAD_MODE.CLASS_LIST, loadInstitutionList );
	}

	function loadInstitutionList() {

		var cacheManagerScript = CacheManagerScript.getInstance();
		cacheManagerScript.loadCacheMangerList( CacheManagerScript.LOAD_MODE.INSTITUTION_LIST, getListData );
	}
	// parse summary list response from server
	function parseListResponse( response, status ) {

		if( response == null || status < 0 ) {

			response = [];

			console.log( "parseListResponse Error: " + status );
		}

		hideLoader();
		
		setStorageData( response, SESSION_OBJECT.STUDENT_SUMMARY_DATA );

		doFilterStudentList();
	}
	// parse summary list response from the storage
	function parseListFromStorage() {

		hideLoader();

		doFilterStudentList();
	}
	function onClickListItem( thisObj ) {

		var isMultiSelectActive = getMultiSelectStatus();

		var backgroundColor = thisObj.css( "backgroundColor" );

		var hexColorCode = rgb2hex( backgroundColor ).toUpperCase(); // convert rgb to hex code

		var index = thisObj.index();

		if( isMultiSelectActive == true ) {

			if( hexColorCode == SELECT_LIST_ITEM_COLOR || hexColorCode == DEFAULT_LIST_ITEM_COLOR ) { // Not selected : Select the list item

				thisObj.css( 'backgroundColor', MULTI_SELECT_LIST_ITEM_COLOR );
				thisObj.find('.bulk-checkbox i').removeClass('fa-circle').addClass('fa-check-circle').css('color','#1976d2');
				setMultiSelectData( index );
			} 
			else { // Selected : Remove the selection

				thisObj.css( 'backgroundColor', DEFAULT_LIST_ITEM_COLOR );
				thisObj.find('.bulk-checkbox i').removeClass('fa-check-circle').addClass('fa-circle').css('color','#bbb');
				removeItemFromMultiSelectData( index );
			}

		} 
		else {
			
			onSingleClickListener( index );
		}
	}
	// If we are slecting single item from from the list without mutiple selection
	function onSingleClickListener( index ) {

		var selectedData = mSelectedDataList[ index ];
		
		var id = selectedData[ SUMMARY_INDEX.STUDENT_ID ];
		sessionStorage.setItem( SESSION_OBJECT.STUDENT_ID, id );
	
		if( mInfoIconClicked == false && mEditIconClicked == false ) {

			openSelectMenu();
		}	
	}

	function clearSearch() {

		$("#search").val("");
	}

	function enableSearch( mode ) {

			if( mode == MODE_SEARCH_ON_KEYUP ) { // Search list onKeyup

				$("#search").keyup( function (e) {

					searchList();
				});
			} else if( mode == MODE_SEARCH_ON_ICON_CLICK ) { // Search list onClick Search ICON

				$("#search_icon").click(function () {

					searchList();
				});
			}
		
	}

	function onClickRefresh(){

		resetMultiSelection();

		resetFilterInfo();

		getListData();

		showLoader( "Refreshing…", "Fetching data…" );
	}

	function onClickAdd() {

		if( !requireLogin() ) return;

		sessionStorage.setItem( SESSION_OBJECT.ADD_EDIT_MODE, INSERT_DATA );

		// You can comment the below two lines and uncomment the last line to restore page mode
		$('#edit_details_title').text('Add New Student');
		openEditDetailsPopup();
		onAddEditDocumentReady();

	}
	function onClickSaveData() {

		var bValid = validateForm();
		if( bValid == true ) {

			var mode = getAddEditMode();

			var title = "Add New";
			var message = "Do you want to add new Student?";
			if( mode == UPDATE_DATA ) {
				title = "Update";
				message = "Do you want to update the Student?";
			}

			if(SettingsScript.FEATURE.ADD_EDIT_CONFIRMATION_MESSAGE == FEATURE_ENABLED){
				
				showConfirmationAlert( message, saveFormData, title, buttonLabels );
			}
			else{

				onConfirmSaveFormData();
			}
		}
	}

	function onClickEdit() {

		if( !requireLogin() ) return;

		sessionStorage.setItem( SESSION_OBJECT.ADD_EDIT_MODE, UPDATE_DATA );

		// You can comment the below two lines and uncomment the last line to restore page mode
		$('#edit_details_title').text('Edit Student');
		openEditDetailsPopup();
		onAddEditDocumentReady();
	}


	function onClickDelete() {

		if( !requireLogin() ) return;

		closeSelectMenu();
		showConfirmationAlert( "Do you want to delete selected Student?", onConfirmDelete, "Message", buttonLabels );
	}

	function searchList() {

		var list = document.getElementById("list_id");
		var listItems = list.getElementsByTagName("ul");

		var input = document.getElementById("search");
		var filter = input.value.toUpperCase();

		for( var i = 0; i < listItems.length; i++ ) {

			var name = listItems[ i ].getElementsByTagName("li")[ 0 ];

			if( name != null ) {

				if( name.innerHTML.toUpperCase().indexOf( filter ) > -1 ) {

					var studentData = mSelectedDataList;

					var index = mSearchList.length;
					mSearchList[index] = studentData[ i ];

					listItems[i].style.display = "";
				} else {

					listItems[i].style.display = "none";
				}
			}
		}

		// Displaying No. of Records
		var totalRecordsLength = listItems.length;
		var searchRecordsLength = $( "ul:visible" ).length - 1;
		var searchRecords = "Total: " + searchRecordsLength + "/" + totalRecordsLength + "(filtered)";
		var totalRecords = "Total: " + totalRecordsLength;
		var searchInput = document.getElementById( "search" ).value;

		if( searchInput == "" ) {

			document.getElementById( "records" ).innerText = totalRecords;
		}
		else {

			document.getElementById( "records" ).innerText = searchRecords;
		}
	}
	function onClickListBackButton() {

		if( getMultiSelectStatus() == true ) {

			resetMultiSelection();
		} 
		else if( $( '#modal_single_select' ).hasClass( 'show' )) {

			closeSelectMenu();
		} 
		else if( $( '#list_details' ).hasClass( 'show' )) {
			closeListDetailsPopup();

		} 
		else if( $( '#edit_details' ).hasClass( 'show' )) {

			if( $( '#photo_select_modal' ).hasClass( 'show' )) {

				closePhotoMenuPopup();
			} 
			else{

				onAddEditClose();				
			}
			
		} 
		else if( $( '#modal_filter' ).hasClass( 'show' )) {

			closeFilterMenu();
		} 
		else if( $('#modal_share_question').hasClass('show')) {

			closeShareMenu();
		}
		else {

			if( SettingsScript.FEATURE.DOUBLE_BACK_PRESS == FEATURE_ENABLED ) {

				onDoublePressBackButton();
			}
			else {

				loadBackButtonEvent();
			}
		}
	}

	function onDoublePressBackButton() {

		if( mDoubleBackToExitPressedOnce == true ) {

			loadBackButtonEvent();
		}
		else{

			mDoubleBackToExitPressedOnce = true;
			showShortBottomToast( "Please click BACK again to exit" );
		}

		setTimeout(function(){ 
			mDoubleBackToExitPressedOnce = false;
		}, 3000);
	}

	function loadBackButtonEvent() {

		clearStorage();

		gotoHome();
	}

	function parseInsertUpdateResponse( response, mode ) {

		var studentList = getStorageData( SESSION_OBJECT.STUDENT_SUMMARY_DATA );

		if( studentList == null ) {

			studentList = [];
		}

		var message = "";
		if ( mode == INSERT_DATA ) {

			var errorData = getStorageData(SESSION_OBJECT.STUDENT_ERROR_DATA);
			if( errorData != null ){

				if( errorData.length > 0 ){

					var errorHandlerScript = ErrorHandlerScript.getInstance();
					errorHandlerScript.syncServerErrorData( getStorageData( SESSION_OBJECT.STUDENT_ERROR_DATA ), errorHandlerScript.deleteErrorData );
				}
			}
			
			var result = getAddEditResultArray( response.id );
			message = "Student has been added successfully";
			
			studentList.push( result );

			setStorageData( studentList, SESSION_OBJECT.STUDENT_SUMMARY_DATA );
			hideLoader();

			getListData();
		}
		else if ( mode == UPDATE_DATA ) {

			var result = getAddEditResultArray( 0 );
			message = "Student has been updated successfully";

			for ( var i = 0; i < studentList.length; i++ ) {

				var data = studentList[ i ];

				if ( data[ INDEX.STUDENT_ID ] == result[ INDEX.STUDENT_ID ] ) {

					studentList[ i ] = result;
				}
			}

			setStorageData( studentList, SESSION_OBJECT.STUDENT_SUMMARY_DATA );
			hideLoader();

			parseListFromStorage();			
		}

		showOperationMessage(message, "Success", closeEditDetailsPopup);		
	}

	function onConfirmDelete( buttonIndex ) {

		if( buttonIndex == BUTTON_CANCEL ) { // Cancel alert dialog

		} 
		else if( buttonIndex == BUTTON_CONFIRM ) { // Confirm

			var deleteDataArray = getDelDataArray();
			showLoader( "Please wait…", "Fetching data…" );
			deleteRows( deleteDataArray );
		}
	}
	function parseDbListResponse( response ) {

		var dataList = [];

		for( var i = 0; i < response.rows.length; i++ ) {

			var data = [];

			data[ INDEX.STUDENT_ID ] = response.rows.item( i )[ DB_FIELD.STUDENT_ID ];
			data[ INDEX.CLASS_ID ] = response.rows.item( i )[ DB_FIELD.CLASS_ID ];
			data[ INDEX.NAME ] = response.rows.item( i )[ DB_FIELD.NAME ];
			data[ INDEX.ROLL_NUMBER ] = response.rows.item( i )[ DB_FIELD.ROLL_NUMBER ];
			data[ INDEX.MOBILE ] = response.rows.item( i )[ DB_FIELD.MOBILE ];
			data[ INDEX.EMAIL ] = response.rows.item( i )[ DB_FIELD.EMAIL ];
			data[ INDEX.PARENT_MOBILE ] = response.rows.item( i )[ DB_FIELD.PARENT_MOBILE ];
			data[ INDEX.TELEGRAM ] = response.rows.item( i )[ DB_FIELD.TELEGRAM ];
			data[ INDEX.PARENT_EMAIL ] = response.rows.item( i )[ DB_FIELD.PARENT_EMAIL ];
			data[ INDEX.INSTITUTION_ID ] = response.rows.item( i )[ DB_FIELD.INSTITUTION_ID ];
			dataList[ i ] = data;
		}

		parseListResponse( dataList, 0 );
	}

	// create an array from the add/edit jsonData. It can be used to update the list after successful Add/Edit operation
	// It can reduce the number of calls to the server after Edit/Add
	function getAddEditResultArray( id ) {

		var data = [];

		if( getAppMode() == MODE_NETWORK_DB ) {

			data[ SUMMARY_INDEX.STUDENT_ID ] = mJsonData[ SUMMARY_JSON_KEY.STUDENT_ID ];
			data[ SUMMARY_INDEX.CLASS_ID ] = mJsonData[ SUMMARY_JSON_KEY.CLASS_ID ];
			data[ SUMMARY_INDEX.NAME ] = mJsonData[ SUMMARY_JSON_KEY.NAME ];
			data[ SUMMARY_INDEX.ROLL_NUMBER ] = mJsonData[ SUMMARY_JSON_KEY.ROLL_NUMBER ];
			data[ SUMMARY_INDEX.MOBILE ] = mJsonData[ SUMMARY_JSON_KEY.MOBILE ];
			data[ SUMMARY_INDEX.EMAIL ] = mJsonData[ SUMMARY_JSON_KEY.EMAIL ];
			data[ SUMMARY_INDEX.PARENT_MOBILE ] = mJsonData[ SUMMARY_JSON_KEY.PARENT_MOBILE ];
			data[ SUMMARY_INDEX.TELEGRAM ] = mJsonData[ SUMMARY_JSON_KEY.TELEGRAM ];
			data[ SUMMARY_INDEX.PARENT_EMAIL ] = mJsonData[ SUMMARY_JSON_KEY.PARENT_EMAIL ];
			data[ SUMMARY_INDEX.INSTITUTION_ID ] = mJsonData[ SUMMARY_JSON_KEY.INSTITUTION_ID ];
		}
		else {

			data[ SUMMARY_INDEX.STUDENT_ID ] = mJsonData[ SUMMARY_INDEX.STUDENT_ID ];
			data[ SUMMARY_INDEX.CLASS_ID ] = mJsonData[ SUMMARY_INDEX.CLASS_ID ];
			data[ SUMMARY_INDEX.NAME ] = mJsonData[ SUMMARY_INDEX.NAME ];
			data[ SUMMARY_INDEX.ROLL_NUMBER ] = mJsonData[ SUMMARY_INDEX.ROLL_NUMBER ];
			data[ SUMMARY_INDEX.MOBILE ] = mJsonData[ SUMMARY_INDEX.MOBILE ];
			data[ SUMMARY_INDEX.EMAIL ] = mJsonData[ SUMMARY_INDEX.EMAIL ];
			data[ SUMMARY_INDEX.PARENT_MOBILE ] = mJsonData[ SUMMARY_INDEX.PARENT_MOBILE ];
			data[ SUMMARY_INDEX.TELEGRAM ] = mJsonData[ SUMMARY_INDEX.TELEGRAM ];
			data[ SUMMARY_INDEX.PARENT_EMAIL ] = mJsonData[ SUMMARY_INDEX.PARENT_EMAIL ];
			data[ SUMMARY_INDEX.INSTITUTION_ID ] = mJsonData[ SUMMARY_INDEX.INSTITUTION_ID ];
		}

		return data;
	}
	function getDelDataArray() {

		mSelectedIdList = [];

		if( mMultiSelect == false ) { // only single item selected

			var selectedId = getSelectedId();

			mSelectedIdList.push( selectedId );
		} 
		else { // Multiple selection

			var selectedData = getMultiSelectData();

			for( var i = 0; i < selectedData.length; i++ ) {

				var selectedId = selectedData[ i ][ SUMMARY_INDEX.STUDENT_ID ];

				mSelectedIdList.push( selectedId );			
			}
		}
			
		return mSelectedIdList;
	}
	function parseDeleteResponse( rowsDeleted, statusCode, response ) {

		if( statusCode == G_ERROR.CODE.DELETE_OPERATION_DEPENDENT_EXISTS ) {

			var errorMsg = response.message;
			
			var message = "Cannot delete the Student." + errorMsg.split("<br>");
			showOperationMessage( message, "Warning", null );
			hideLoader();
		}
		else{

			var studentList = getStorageData( SESSION_OBJECT.STUDENT_SUMMARY_DATA );

			for( var i = 0; i < mSelectedIdList.length; i++ ) {

				var deletedId = mSelectedIdList[ i ];

				for( var j = 0; j < studentList.length; j++ ) {

					var data = studentList[ j ];
					if( data[ SUMMARY_INDEX.STUDENT_ID ] == deletedId ) {

						studentList.splice( j, 1 );
					}
				}
			}

			setStorageData( studentList, SESSION_OBJECT.STUDENT_SUMMARY_DATA );

			if( mMultiSelect == true ) {

				resetMultiSelection();
			}

			parseListFromStorage();

			showOperationMessage( "Selected Student(s) has been deleted successfully", "Success", null );
		}
	}
	function getSelectedId() {

		var id = 0;

		if(sessionStorage.hasOwnProperty(SESSION_OBJECT.STUDENT_ID)) {
		
			id = sessionStorage.getItem( SESSION_OBJECT.STUDENT_ID );
		}

		return id;
	}

	function getAddEditMode() {

		var mode = parseInt( sessionStorage.getItem( SESSION_OBJECT.ADD_EDIT_MODE) );

		return mode;
	}
	// get selected data for populate Edit form
	function getSelectedData() {

		var data = [];

		var studentList = getStorageData( SESSION_OBJECT.STUDENT_DATA );

		if( studentList != null ) {

			var selectedId = getSelectedId();

			data = studentList.find( obj => {
				return obj[ 0 ] == selectedId
			});

			if( typeof data === 'undefined' || data == null ) {

				data = [];
			}
		}

		return data;
	}

	// get selected summary list data
	function getSelectedSummaryListData() {

		var data = [];

		var studentList = getStorageData( SESSION_OBJECT.STUDENT_SUMMARY_DATA );

		if( studentList != null ) {

			var selectedId = getSelectedId();

			data = studentList.find( obj => {
				return obj[ 0 ] == selectedId
			});

			if( typeof data === 'undefined' || data == null ) {

				data = [];
			}
		}

		return data;
	}
	//---------- Multiple items selection ------------

	function onTapHold( thisObj ) {

		var index = thisObj.index();
		console.log(index);
		thisObj.css('backgroundColor', MULTI_SELECT_LIST_ITEM_COLOR);

		$('#btn_add').hide();
		$('#btn_refresh').hide();
		//$('#btn_upload').hide();

		$('#btn_check_mark').show();
		$('#btn_un_check_mark').show();
		$("#btn_multiselect_option").show();

		setMultiSelectStatus(true);
		setMultiSelectData(index);
	}

	// Set whether multiple selecction is required or not true/false
	function setMultiSelectStatus( isActive ) {

		mMultiSelect = isActive;

		// Show / hide checkboxes on all cards
		var checkboxes = document.querySelectorAll( '.bulk-checkbox' );
		for( var _i = 0; _i < checkboxes.length; _i++ ) {
			checkboxes[ _i ].style.display = isActive ? 'inline' : 'none';
		}
		if( !isActive ) {
			var icons = document.querySelectorAll( '.bulk-checkbox i' );
			for( var _j = 0; _j < icons.length; _j++ ) {
				icons[ _j ].className = 'far fa-circle';
				icons[ _j ].style.color = '#bbb';
			}
		}
	}

	function getMultiSelectStatus() {

		return mMultiSelect;
	}

	function setMultiSelectData( index ) {

		var arrayIndex = mMultiSelectedList.length;

	

		mMultiSelectedList[ arrayIndex ] = mSearchList[ index ];
	}
	
	function getMultiSelectData() {

		return mMultiSelectedList;
	}

	// Open multiple selection option on click of 3 dots at the list top right corner
	function openMultiSelectOptions() {

		var selectedData = getMultiSelectData();
		console.log( selectedData );

		addMultiSelectModal();
		openMultiSelectMenu();
	}

	function onClickSelectAll() {

		var list = document.getElementById( "list_id" );
		var listItems = list.getElementsByTagName( "ul" );

		mMultiSelectedList = [];

		for( var i = 0; i < listItems.length; i++ ) {

			listItems[ i ].style.backgroundColor = MULTI_SELECT_LIST_ITEM_COLOR;
			var icon = listItems[ i ].querySelector( '.bulk-checkbox i' );
			if( icon ) { icon.className = 'fas fa-check-circle'; icon.style.color = '#1976d2'; }
			setMultiSelectData(i);
		}
	}

	// reset all the multiple selected rows

	function resetMultiSelection() {

		if( $( '#modal_share_student' ).hasClass( 'show' )) {

			closeShareMenu();
		}
		else {
			closeMultiSelectMenu();
			parseListFromStorage();

			setMultiSelectStatus( false );
			mMultiSelectedList = [];

			$( '#btn_check_mark' ).hide();
			$( '#btn_un_check_mark' ).hide();
			$( '#btn_multiselect_option' ).hide();
			   
			if( checkRolePermission( SOFTWARE_FEATURE_CONST.ADD_STUDENT ) == true ) {

				$( '#btn_add' ).show();
			}
			else {
			
				$( '#btn_add' ).hide();
			}
			
			$( '#btn_refresh' ).show();
			//$( '#btn_upload' ).show();
			clearSearch();
		}		
	}

	function removeItemFromMultiSelectData( index ) {

		mMultiSelectedList.splice( index, 1 );
	}


	function onClickMultiRowDelete() {

		if( !requireLogin() ) return;

		closeMultiSelectMenu();

		showConfirmationAlert( "Do you want to delete selected Rows?", onConfirmDelete, "Message", buttonLabels );
	}


	function onClickMultiOption1() {

		closeMultiSelectMenu();

		console.log( "Multiple selection option 1: TBD" );
	}

	function onClickMultiOption2() {

		closeMultiSelectMenu();

		console.log( "Multiple selection option 2: TBD" );
	}

	function openSelectMenu() {

		$( '#modal_single_select' ).modal( 'show' );
	}

	function closeSelectMenu() {

		$( '#modal_single_select' ).modal( 'hide' );
	}

	function openMultiSelectMenu() {

		$( '#modal_multiselect' ).modal( 'show' );
	}

	function closeMultiSelectMenu() {

		$( '#modal_multiselect' ).modal( 'hide' );
	}

	function openPhotoMenuPopup() {

		$( '#photo_select_modal' ).modal( 'show' );
	}

	function closePhotoMenuPopup() {

		$( '#photo_select_modal' ).modal( 'hide' );
	}


	function openListDetailsPopup() {

		$( '#list_details' ).modal( 'show' );
	}

	function openFileMenuPopup() {

		$( '#file_select_modal' ).modal( 'show' );
	}

	function closeFileMenuPopup() {

		$( '#file_select_modal' ).modal( 'hide' );
	}

	function closeListDetailsPopup() {

		$( '#list_details' ).modal( 'hide' );
	}

	function openEditDetailsPopup() {

		$( '#edit_details' ).modal( 'show' );
	}

	function closeEditDetailsPopup() {

		if ( $( '#edit_details' ).length ) {

			$( '#edit_details' ).modal( 'hide' );
		}
		else {
			// Page mode (student-edit.html has no #edit_details modal) — go back
			// to the single-student detail page instead of hiding a modal.
			window.location.href = './student-view.html';
		}

		mEditIconClicked = false;
		mInfoIconClicked = false;
	}

	function scrollEditDetailsPopup() {
		
		setTimeout( function(){ 			
			$( 'div.modal-body' ).scrollTop( 0 );
		}, 500 );
	}


	function closeImageButton() {

		$( FORM_FIELD.PHOTO_PATH ).removeAttr( 'src' );
		$( FORM_FIELD.PHOTO_DIV ).hide();
		mFileList = [];
		mImageClosed = true;
		mUploadedImage = [];
		enableSaveButton( true );
	}

	function closeFileButton() {

		$( FORM_FIELD.DOCUMENTS_PATH ).text( '' );
		$( FORM_FIELD.DOCUMENT_DIV ).hide();
		mFileClosed = true;
		mUploadedFiles = [];
		enableSaveButton( true );
	}
	function openFilterMenu() {

		$('#modal_filter').modal('show');
	}

	function closeFilterMenu() {

		$('#modal_filter').modal('hide');
	}

	function openShareMenu() {

		$('#modal_share').modal('show');
	}

	function closeShareMenu() {

		$('#modal_share').modal('hide');
	}
	
/*	
	function openDetailsListMenu() {

		$( '#modal_detail_single_select' ).modal( 'show' );
	}

	function closeDetailsListMenu() {

		$( '#modal_detail_single_select' ).modal( 'hide' );
	}
*/

	function createHtmlListItem( data, index ) {

		var esc = function(v){ return (v==null?'':String(v)).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];}); };
		var name        = esc( data[ SUMMARY_INDEX.NAME ] || '—' );
		var mobile      = esc( data[ SUMMARY_INDEX.MOBILE ] || '—' );
		var email       = esc( data[ SUMMARY_INDEX.EMAIL ] || '—' );
		var classId     = data[ SUMMARY_INDEX.CLASS_ID ];
		var classList   = getStorageData( SESSION_OBJECT.CLASS_LIST ) || [];
		var categoryName = '—';
		for( var ci = 0; ci < classList.length; ci++ ) {
			if( classList[ ci ][ 0 ] == classId ) { categoryName = esc( classList[ ci ][ 1 ] ); break; }
		}
		var seqNumber = index + 1 +') ';

		var infoIconHtml = '<i onclick="event.stopPropagation();StudentScript.getInstance().onClickInfoIcon('+ index +');" class="fa fa-info-circle text-info tap-target-icon tap-target-icon--clustered" aria-hidden="true" title="Info"></i>';
		var editIconHtml = '';
		var deleteIconHtml = '';
		if( checkRolePermission( SOFTWARE_FEATURE_CONST.EDIT_INSTITUTION ) == true ) {

			editIconHtml = '<i onclick="event.stopPropagation();StudentScript.getInstance().onClickEditIcon('+ index +');" class="fas fa-edit text-info tap-target-icon tap-target-icon--clustered" title="Edit" style="margin-left:12px;"></i>';
			deleteIconHtml = '<i onclick="event.stopPropagation();window.StudentUX&&window.StudentUX.confirmDelete('+ index +');" class="fas fa-trash-alt text-danger tap-target-icon tap-target-icon--clustered" title="Delete" style="margin-left:12px;cursor:pointer;"></i>';
		}

		var htmlListItem =
			'<ul class="list-dis student-card entity-card" id="list_card" onselectstart="return false" data-index="' + index + '" role="group" aria-label="' + name + '">' +
			'<span class="bulk-checkbox" aria-hidden="true"><i class="far fa-circle" style="font-size:20px;color:#bbb;"></i></span>' +
				'<li class="entity-card-head">' +
					'<span class="entity-card-title">' + seqNumber + name + '</span>' +
					'<span class="entity-card-actions">' + infoIconHtml + editIconHtml + deleteIconHtml + '</span>' +
				'</li>' +
				'<li class="entity-card-meta"><i class="fas fa-phone-alt" aria-hidden="true"></i><span>' + mobile + '</span></li>' +
				'<li class="entity-card-meta"><i class="fas fa-envelope" aria-hidden="true"></i><span>' + email + '</span></li>' +
				'<li class="entity-card-meta"><i class="fas fa-layer-group" aria-hidden="true"></i><span>' + categoryName + '</span></li>' +
			'</ul>';

		return htmlListItem;
	}

	// Set selected photo or captured photo into the Add/Edit form
	function setSelectedPhoto() {

		$( FORM_FIELD.PHOTO_DIV ).show();
		
		enableSaveButton(true);

		$( FORM_FIELD.PHOTO_PATH ).attr( "src", mFileList[0] );
	}


	function bindFormEventHandlers() {
		$( '#edit_details' ).on( "change", 'select, input, textarea', enableSaveButton );
		$( '#edit_details' ).on( "keyup", 'input, textarea', enableSaveButton );
	}

	function enableSaveButton( param ) {

		if( param != undefined && param == false ) {
			document.getElementById( "save_div" ).style.display = "none";
			return;
		}
		else{

			document.getElementById( "save_div" ).style.display = "block";
			return;
		}
	}


	// Select MAX id from the 
	function getMaxId( callback ) {

		var query = "SELECT MAX( " + DB_FIELD.STUDENT_ID + " ) AS maxcount FROM " + TABLE_NAME;

		getMaxDbId( query, callback );	//please change function name at its definition in db.handler.js to this name if not same as this.
	}

	function createTableStudent( callback ) {

		var query = 'CREATE TABLE IF NOT EXISTS ' + TABLE_NAME + ' (' +
			DB_FIELD.STUDENT_ID + ' INTEGER PRIMARY KEY ,' +
			DB_FIELD.CLASS_ID + ' INTEGER ,' +
			DB_FIELD.NAME + ' TEXT ,' +
			DB_FIELD.ROLL_NUMBER + ' TEXT ,' +
			DB_FIELD.MOBILE + ' TEXT ,' +
			DB_FIELD.EMAIL + ' TEXT ,' +
			DB_FIELD.PARENT_MOBILE + ' TEXT ,' +
			DB_FIELD.TELEGRAM + ' TEXT ,' +
			DB_FIELD.PARENT_EMAIL + ' TEXT ,' +
			DB_FIELD.INSTITUTION_ID + ' INTEGER' +
			')';

		executeQuery( query, callback );
	}


	function getInsertQuery() {

		var query = 'INSERT INTO ' + TABLE_NAME + '(' +

			DB_FIELD.STUDENT_ID + ',' +
			DB_FIELD.CLASS_ID + ',' +
			DB_FIELD.NAME + ',' +
			DB_FIELD.ROLL_NUMBER + ',' +
			DB_FIELD.MOBILE + ',' +
			DB_FIELD.EMAIL + ',' +
			DB_FIELD.PARENT_MOBILE + ',' +
			DB_FIELD.TELEGRAM + ',' +
			DB_FIELD.PARENT_EMAIL + ',' +
			DB_FIELD.INSTITUTION_ID +
			') VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)';
		return query;
	}

	function getUpdateQuery() {

		var query = 'UPDATE ' + TABLE_NAME + ' SET ' +
			DB_FIELD.STUDENT_ID + '=?, ' +
			DB_FIELD.CLASS_ID + '=?, ' +
			DB_FIELD.NAME + '=?, ' +
			DB_FIELD.ROLL_NUMBER + '=?, ' +
			DB_FIELD.MOBILE + '=?, ' +
			DB_FIELD.EMAIL + '=?, ' +
			DB_FIELD.PARENT_MOBILE + '=?, ' +
			DB_FIELD.TELEGRAM + '=?, ' +
			DB_FIELD.PARENT_EMAIL + '=?, ' +
			DB_FIELD.INSTITUTION_ID +' =? WHERE ' +
			DB_FIELD.STUDENT_ID + '=' + getSelectedId();

		return query;
	}


	function getListFromServer( onSuccess, callback ) {

		var mode = getAppMode();

		if( mode == MODE_NETWORK_DB ) { 
			
			var sessionId = getSessionId();
			var organizationId = getOrganizationId();

			// mode = 2 : CordovaApp, mode = 1 : webapp
			var appMode = MODE_CORDOVA_APP;
	
			var url = getServerUrl() + ROOT_URL + URL + URL_SELECT /* OR URL_SUMMARY*/ + "?organization_id=" + organizationId + "&mode="+ appMode +"&s_id=" + sessionId;
	
			fetchDataFromServer( url, onSuccess, onErrorFetchData, callback );
		}
		else {

			var query = "SELECT * FROM " + TABLE_NAME;
			selectList( query, parseLocalData, onSuccess, callback );
		}
	}
	function parseLocalData(response, onSuccess, callback) {
		var dataList = [];
		if( response.rows.length == 0 ) {

			onSuccess( dataList, callback );
		}

		for( var i = 0; i < response.rows.length; i++ ) {
			var data = [];

			data[ INDEX.STUDENT_ID ] = response.rows.item( i )[ DB_FIELD.STUDENT_ID ];

			data[ INDEX.CLASS_ID ] = response.rows.item( i )[ DB_FIELD.CLASS_ID ];

			data[ INDEX.NAME ] = response.rows.item( i )[ DB_FIELD.NAME ];

			data[ INDEX.ROLL_NUMBER ] = response.rows.item( i )[ DB_FIELD.ROLL_NUMBER ];

			data[ INDEX.MOBILE ] = response.rows.item( i )[ DB_FIELD.MOBILE ];

			data[ INDEX.EMAIL ] = response.rows.item( i )[ DB_FIELD.EMAIL ];

			data[ INDEX.PARENT_MOBILE ] = response.rows.item( i )[ DB_FIELD.PARENT_MOBILE ];

			data[ INDEX.TELEGRAM ] = response.rows.item( i )[ DB_FIELD.TELEGRAM ];

			data[ INDEX.PARENT_EMAIL ] = response.rows.item( i )[ DB_FIELD.PARENT_EMAIL ];

			data[ INDEX.INSTITUTION_ID ] = response.rows.item( i )[ DB_FIELD.INSTITUTION_ID ];
			dataList[ i ] = data;

			if( i == ( response.rows.length - 1 ) ) {

				onSuccess( dataList, callback );
			}
		}
	}

	function onErrorFetchData( url, description, logData, flag ){

		var errorHandlerScript = ErrorHandlerScript.getInstance();
		errorHandlerScript.saveErrorData( "Student", url, "", description, logData, flag, null );
	}

	function onInfoViewDocumentReady() {


		if( getAppMode() == MODE_NETWORK_DB ) {

			fetchNetworkData({
				callback: parsePreviewResponse
			});
		}
		else {

			fetchDbData({
				callback: parsePreviewResponse
			});
		}

	}

	function parsePreviewResponse( response, statusCode ) {
		
		if( getAppMode() == MODE_NETWORK_DB ) {

			setStorageData( response, SESSION_OBJECT.INSTITUTION_DATA );
		}
		else {

			var i = 0;

			var data = [];			

			data[ INDEX.STUDENT_ID ] = response.rows.item( i )[ DB_FIELD.STUDENT_ID ];

			data[ INDEX.CLASS_ID ] = response.rows.item( i )[ DB_FIELD.CLASS_ID ];

			data[ INDEX.NAME ] = response.rows.item( i )[ DB_FIELD.NAME ];

			data[ INDEX.ROLL_NUMBER ] = response.rows.item( i )[ DB_FIELD.ROLL_NUMBER ];

			data[ INDEX.MOBILE ] = response.rows.item( i )[ DB_FIELD.MOBILE ];

			data[ INDEX.EMAIL ] = response.rows.item( i )[ DB_FIELD.EMAIL ];

			data[ INDEX.PARENT_MOBILE ] = response.rows.item( i )[ DB_FIELD.PARENT_MOBILE ];

			data[ INDEX.TELEGRAM ] = response.rows.item( i )[ DB_FIELD.TELEGRAM ];

			data[ INDEX.PARENT_EMAIL ] = response.rows.item( i )[ DB_FIELD.PARENT_EMAIL ];

			data[ INDEX.INSTITUTION_ID ] = response.rows.item( i )[ DB_FIELD.INSTITUTION_ID ];
			var dataList = [];
			dataList.push(data);

			setStorageData( dataList, SESSION_OBJECT.STUDENT_DATA );
		}

		setPreview();
	}

	// onClick List item detail view
	function setPreview() {

		var data =  getSelectedData();

		mInfoIconClicked = false;
		mEditIconClicked = false;
		$(FORM_FIELD_INFO.LBL_STUDENT_ID).text( data[INDEX.STUDENT_ID] );
		$(FORM_FIELD_INFO.LBL_CLASS_ID).text( data[INDEX.CLASS_ID] );
		$(FORM_FIELD_INFO.LBL_NAME).text( data[INDEX.NAME] );
		$(FORM_FIELD_INFO.LBL_ROLL_NUMBER).text( data[INDEX.ROLL_NUMBER] );
		var mobileVal = data[INDEX.MOBILE];
		if( mobileVal !== "" && mobileVal !== null && mobileVal !== undefined ) {
			$(FORM_FIELD_INFO.LBL_MOBILE).html( '<a href="tel:' + mobileVal + '" style="color:inherit;text-decoration:underline;">' + mobileVal + '</a>' );
		}
		else {
			$(FORM_FIELD_INFO.LBL_MOBILE).text( mobileVal );
		}

		var emailVal = data[INDEX.EMAIL];
		if( emailVal !== "" && emailVal !== null && emailVal !== undefined ) {
			$(FORM_FIELD_INFO.LBL_EMAIL).html( '<a href="https://mail.google.com/mail/?view=cm&fs=1&to=' + emailVal + '" target="_blank" style="color:inherit;text-decoration:underline;">' + emailVal + '</a>' );
		}
		else {
			$(FORM_FIELD_INFO.LBL_EMAIL).text( emailVal );
		}

		$(FORM_FIELD_INFO.LBL_PARENT_MOBILE).text( data[INDEX.PARENT_MOBILE] );
		$(FORM_FIELD_INFO.LBL_TELEGRAM).text( data[INDEX.TELEGRAM] );
		$(FORM_FIELD_INFO.LBL_PARENT_EMAIL).text( data[INDEX.PARENT_EMAIL] );
		$(FORM_FIELD_INFO.LBL_INSTITUTION_ID).text( data[INDEX.INSTITUTION_ID] );

		var photoPath = data[ INDEX.PHOTO_PATH ];
		if( photoPath !== "" && photoPath !== null ) {

			$( '#preview_image_div' ).show();
			$( '#preview_image_id' ).attr( 'src', photoPath);
		}
		else{

			$( '#preview_image_div' ).hide();
			$( '#preview_image_id' ).removeAttr( 'src' );	
		}

		var docPath = data[ INDEX.DOCUMENT_PATH ];
		if( docPath.length > 0 && docPath !== null && docPath !== '' ) {

			var fileList = JSON.parse( docPath );
			var fileName = getUriFileName( fileList[ 0 ] );

			$( '#preview_doc_div' ).show();
			$( '#preview_doc_id' ).text( fileName );
		}
		else{

			$( '#preview_doc_div' ).hide();
			$( '#preview_doc_id' ).text( '' );
		}

	}
	function doFilterStudentList() {

		clearSearch();
		
		var list = getStorageData( SESSION_OBJECT.STUDENT_SUMMARY_DATA );

		var classId = parseInt( $('#filter_class_id').val() );
		var className = $( "#filter_class_id option:selected" ).text();


		var institutionId = parseInt( $('#filter_institution_id').val() );
		var institutionName = $( "#filter_institution_id option:selected" ).text();


		// Set selected Ids to Session storage
		sessionStorage.setItem( SESSION_OBJECT.CLASS_ID, classId );

		sessionStorage.setItem( SESSION_OBJECT.INSTITUTION_ID, institutionId );

		if( list == null || list.length <= 0 ){

			showFilteredList( "" );
		}
		else if(  classId == 0  && institutionId == 0 ){

			showFilteredList( list );
		}
		else {

			var data = [];

			data = list.filter( item =>  
				( (classId > 0)? item[SUMMARY_INDEX.CLASS_ID] == classId : ( item[SUMMARY_INDEX.CLASS_ID] != classId || item[SUMMARY_INDEX.CLASS_ID] == 0 ) ) &&
				( (institutionId > 0)? item[SUMMARY_INDEX.INSTITUTION_ID] == institutionId : ( item[SUMMARY_INDEX.INSTITUTION_ID] != institutionId || item[SUMMARY_INDEX.INSTITUTION_ID] == 0 ) )
			);
			
			showFilteredList( data );
		}
		


		showFilterInfo( className, institutionName );
		closeFilterMenu();					
	}
	function showFilteredList( response ) {

		if( response == null || response === "" ) {

			response = []; // an empty array
		}
		mSearchList = response;

		mSelectedDataList = response; // Initializing the Selected data array

		mMultiSelectedList = []; // Initializing the Selected data array

		var htmlContent = "";
		for( var i = 0; i < response.length; i++ ) {

			var data = response[ i ];

			htmlContent += createHtmlListItem( data, i );
		}

		var list = getStorageData( SESSION_OBJECT.STUDENT_SUMMARY_DATA );
		var totalCount = list ? list.length : 0;


		// Displaying No. of Records
		var totalRecords = response.length;

		var records = "Total: " + totalRecords;
		if( totalRecords < totalCount ) {

			records += "/" + totalCount;
		}
		
		document.getElementById( "records" ).innerText = records;

		setListToView( htmlContent );
	}


	function showFilter() {

		var classList = getStorageData( SESSION_OBJECT.CLASS_LIST );
		setClassFilterSelection( classList );

		var institutionList = getStorageData( SESSION_OBJECT.INSTITUTION_LIST );
		setInstitutionFilterSelection( institutionList );

		openFilterMenu();
	}

	function setClassFilterSelection( classList ) {

		var selectedId = getFilterSelectionIds( SESSION_OBJECT.CLASS_ID );

		var classScript = ClassScript.getInstance();
		classScript.populateSelection( classList, '#filter_class_id', selectedId );
	}

	function setInstitutionFilterSelection( institutionList ) {

		var selectedId = getFilterSelectionIds( SESSION_OBJECT.INSTITUTION_ID );

		var institutionScript = InstitutionScript.getInstance();
		institutionScript.populateSelection( institutionList, '#filter_institution_id', selectedId );
	}

	function showFilterInfo( className, institutionName ) {

		$( '#show_all_div' ).show();
		var classText = '';
		$( '#class_name_div' ).hide();
		if( className !== "Select All" && className != null ){

			classText = className;
			$( '#show_all_div' ).hide();
			$( '#class_name_div' ).show();
		}

		var institutionText = '';
		$( '#institution_name_div' ).hide();
		if( institutionName !== "Select All" && institutionName != null ){

			institutionText = institutionName;
			$( '#show_all_div' ).hide();
			$( '#institution_name_div' ).show();
		}

		$( "#class_name" ).text( classText );
		$( "#institution_name" ).text( institutionText );
	}

	function getFilterSelectionIds( key ){

		var selectedId = sessionStorage.getItem( key );

		if( selectedId == null ) {

			selectedId = 0;
		}

		return selectedId;
	}


	function resetFilterInfo(){
		// Reset filter info

		sessionStorage.removeItem( SESSION_OBJECT.CLASS_ID );
		$( '#filter_class_id' ).val( 0 );


		sessionStorage.removeItem( SESSION_OBJECT.INSTITUTION_ID );
		$( '#filter_institution_id' ).val( 0 );


	}

	function populateSelection( listData, formField, selectedValueId ) {

		if( listData == null ) {
			listData = [];
		}

		$(formField).empty(); //remove all child nodes

		var newOption = $('<option value="0" >Select Student</option>');
		if( formField === '#filter_student_id' ) { // For filter we will show "Select All" as an option

			newOption = $( '<option value="0" >Select All</option>' );
		}

		$(formField).append( newOption );
		$(formField).trigger( "chosen:updated" );
		for( var index = 0; index < listData.length; index++ ) {

			var id = listData[ index ][ INDEX.STUDENT_ID ];
			var name = listData[ index ][ INDEX.NAME ];	// UPDATE THIS as per Object

			var option = document.createElement( 'option' );
			option.value = id;
			option.text = name;

			$(formField).append( option );

			if( id == selectedValueId && id != 0 ) {

				$(formField).val( id ).change();
			}
		}
	}
	// Show Student info on click of info icon in the list item
	// Info/detail view is intentionally available to guests (no login required).
	// Page mode: navigates to a dedicated page (student-view.html) instead of
	// opening the Info modal popup. student-view.html reads the student id
	// that we store below in sessionStorage and renders the same fields.
	function onClickInfoIcon( index ){

		mInfoIconClicked = true;

		var selectedData = mSelectedDataList[ index ];

		var id = selectedData[ SUMMARY_INDEX.STUDENT_ID ];
		sessionStorage.setItem( SESSION_OBJECT.STUDENT_ID, id );

		// Cache full data array so student-view.html can render immediately
		// without waiting for a network round-trip (zero-latency hand-off).
		try {
			sessionStorage.setItem( 'perf_student_view',
				JSON.stringify({ ts: Date.now(), data: selectedData }) );
		} catch(e) {}

		window.location.href = './student-view.html';
	}

	// Open Edit Student on click of edit icon in the list item
	// Page mode: navigates to a dedicated page (student-edit.html) instead of
	// opening the Edit modal popup.
	function onClickEditIcon( index ) {

		if( !requireLogin() ) return;

		mEditIconClicked = true;

		var selectedData = mSelectedDataList[ index ];

		var id = selectedData[ SUMMARY_INDEX.STUDENT_ID ];
		sessionStorage.setItem( SESSION_OBJECT.STUDENT_ID, id );

		sessionStorage.setItem( SESSION_OBJECT.ADD_EDIT_MODE, UPDATE_DATA );
		window.location.href = './student-edit.html';
	}
	// Start - Share Student data
	function onClickShare(){

		var messageTitle = "Confirm";
		var message = "Do you want to share Student(s)?";
		showConfirmationAlert( message, onConfirmShare, messageTitle, buttonLabels );
	}

	function onConfirmShare(buttonIndex){

		if( buttonIndex == BUTTON_CANCEL ) {
			
			// Cancel alert dialog
		} 
		else if( buttonIndex == BUTTON_CONFIRM ) { // Confirm

			var data = getShareData();

			if( mShareMode == MODE_SHARE_EMAIL ) { // Share by EMAIL

				onClickShareByEmail( data );
			}
			else { // Share by WhatsApp

				onClickShareByWhatsApp( data );
			}			
		}		
	}

	function onClickShareByEmail( data ){

		var subject = "Student(s)";
		var body = data;
		var filePath = "";
		var email = "";

		if( mMultiSelect == true ) {
					
			resetMultiSelection();
		}

		invokeMail( subject, body, filePath, email );
	}

	function onClickShareByWhatsApp( data ){

		shareOnWhatsApp( data );

		if( mMultiSelect == true ) {

			resetMultiSelection();
		}
	}

	function getShareData() {

		var resultText = "";
		if( mMultiSelect == true ){

			var selectedData = getMultiSelectData();
		
			for( var i = 0; i < selectedData.length; i++ ) {

				var seqNumber = i + 1;
				resultText += getFormattedData( seqNumber, selectedData[i] );
			}
		}
		else { // Single Click Selection

			var selectedData = getSelectedSummaryListData();
			var seqNumber = 1;
			resultText += getFormattedData( seqNumber, selectedData );		
		}

		return resultText;
	}

	function getFormattedData( seqNumber, selectedData ) {

		var resultText = "";

/*	Write your code in here
		var name = selectedData[SUMMARY_INDEX.FIRST_NAME] + " " + selectedData[SUMMARY_INDEX.LAST_NAME];

		var mobileNumber = selectedData[SUMMARY_INDEX.MOBILE_NUMBER];
		

		if( mShareMode == MODE_SHARE_EMAIL ){ // Share by EMAIL

			resultText += seqNumber +") " + name + "<br>";
			resultText += mobileNumber + "<br><br>";
		}
		else { // Share by WhatsApp

			resultText += "_*" + seqNumber +") " + name + "*_\n";
			resultText += "*" + mobileNumber + "*\n\n";
		}
*/		
		return resultText;
	}
	// End - Share data

	function init() {
		return {
			//expose all public instance methods
			setStorageData: setStorageData,
			getStorageData: getStorageData,
			onListDocumentReady: onListDocumentReady,
			onInfoViewDocumentReady: onInfoViewDocumentReady,
			onClickListBackButton: onClickListBackButton,
			onAddEditDocumentReady: onAddEditDocumentReady,
			onConfirmNetworkSaveData: onConfirmNetworkSaveData,
			bindFormEventHandlers: bindFormEventHandlers,
			enableSaveButton:enableSaveButton,
			getListFromServer:getListFromServer,
			populateSelection:populateSelection,
			onClickInfoIcon: onClickInfoIcon,
			onClickEditIcon: onClickEditIcon,
			// setSelectedPhoto: setSelectedPhoto,
			closeImageButton: closeImageButton,
			closeFileButton: closeFileButton,
			uploadDocuments: uploadDocuments,
			createTableStudent: createTableStudent,
			getInsertQuery: getInsertQuery
		};
	}

	return {
		// Get the Singleton instance if one exists
		// or create one if it doesn't
		getInstance: function () {
			if ( instance == null ) {
				instance = init();
			}
			return instance;
		},
		//expose all public method and objects here
		INDEX: INDEX,
		SUMMARY_INDEX : SUMMARY_INDEX,
		JSON_KEY: JSON_KEY,
		SUMMARY_JSON_KEY: SUMMARY_JSON_KEY,
		LABEL: LABEL,
		FORM_FIELD: FORM_FIELD,
		URL: URL,
		TABLE_NAME: TABLE_NAME
	};
})();
