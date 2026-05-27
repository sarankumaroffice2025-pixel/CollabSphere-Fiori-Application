/*global QUnit*/

sap.ui.define([
	"comcollabspheresettings/controller/ManageCollabsphereSettings.controller"
], function (Controller) {
	"use strict";

	QUnit.module("ManageCollabsphereSettings Controller");

	QUnit.test("I should test the ManageCollabsphereSettings controller", function (assert) {
		var oAppController = new Controller();
		oAppController.onInit();
		assert.ok(oAppController);
	});

});
