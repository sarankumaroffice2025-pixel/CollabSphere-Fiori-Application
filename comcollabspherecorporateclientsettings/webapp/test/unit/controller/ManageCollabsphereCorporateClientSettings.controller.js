/*global QUnit*/

sap.ui.define([
	"comcollabspherecorporateclientsettings/controller/ManageCollabsphereCorporateClientSettings.controller"
], function (Controller) {
	"use strict";

	QUnit.module("ManageCollabsphereCorporateClientSettings Controller");

	QUnit.test("I should test the ManageCollabsphereCorporateClientSettings controller", function (assert) {
		var oAppController = new Controller();
		oAppController.onInit();
		assert.ok(oAppController);
	});

});
