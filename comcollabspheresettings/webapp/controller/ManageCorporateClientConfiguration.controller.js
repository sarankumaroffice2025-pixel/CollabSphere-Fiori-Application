sap.ui.define(
  [
    "sap/ui/core/mvc/Controller",
    "sap/ui/core/Fragment",
    "sap/m/MessageToast",
    "sap/m/MessageBox",
    "sap/m/Dialog",
  ],
  (Controller, Fragment, MessageToast, MessageBox, Dialog) => {
    "use strict";

    return Controller.extend(
      "comcollabspheresettings.controller.ManageCorporateClientConfiguration",
      {
        formatter: {
          formatActiveStatusText: function (oStatus) {
            return oStatus === "Yes" || oStatus === true
              ? "Active"
              : "Inactive";
          },

          formatActiveStatusState: function (oStatus) {
            return oStatus === "Yes" || oStatus === true ? "Success" : "Error";
          },

          formatActiveStatusIcon: function (oStatus) {
            return oStatus === "Yes" || oStatus === true
              ? "sap-icon://status-positive"
              : "sap-icon://status-negative";
          },
        },

        onSideNavigationToggle(oEvent) {
          const oSideNavigation = this.byId("corporateClientSideNavigation");
          oSideNavigation.getExpanded()
            ? oSideNavigation.setExpanded(false)
            : oSideNavigation.setExpanded(true);
        },

        onNavigationItemPress(oEvent) {
          const oKey = oEvent.getParameter("item").getKey();
          this.byId("corporatePage").setVisible(oKey === "Corporate");
          this.byId("clientPage").setVisible(oKey === "Client");
        },

        // ComboBoxes bound to an OData list load their items asynchronously.
        // Calling setSelectedKey() before that list has arrived silently
        // does nothing, since there's no matching Item yet to select.
        // requestContexts() resolves immediately if data is already cached,
        // and properly awaits a fresh fetch otherwise.
        async _waitForComboBoxItems(oComboBox) {
          const oBinding = oComboBox.getBinding("items");
          if (!oBinding) {
            return;
          }
          await oBinding.requestContexts();
        },

        onNavigateHome() {
          this.getOwnerComponent()
            .getRouter()
            .navTo("RouteManageCollabsphereSettings");
        },

        async onAddCorporate() {
          if (!this.oAddCorporateDialog) {
            this.oAddCorporateDialog = await Fragment.load({
              id: "addCorporateDialog",
              name: "comcollabspheresettings.fragment.AddCorporateDialog",
              controller: this,
            });
            this.getView().addDependent(this.oAddCorporateDialog);
          }
          // The dialog instance is cached and reused, so clear out whatever
          // was left over from the last time it was opened.
          Fragment.byId("addCorporateDialog", "corporateNameInput").setValue("");
          Fragment.byId("addCorporateDialog", "corporateURLInput").setValue("");
          this.oAddCorporateDialog.open();
        },

        onCancelCreateCorporate() {
          this.oAddCorporateDialog.close();
        },

        async onCreateCorporate() {
          const sCorporateName = Fragment.byId(
            "addCorporateDialog",
            "corporateNameInput",
          ).getValue();
          const sCorporateURL = Fragment.byId(
            "addCorporateDialog",
            "corporateURLInput",
          ).getValue();

          const oModel = this.getOwnerComponent().getModel("collabsphereModel");
          try {
            const oAction = oModel.bindContext("/createCorporate(...)");
            oAction.setParameter("data", {
              corporateName: sCorporateName,
              corporateURL: sCorporateURL,
            });
            await oAction.execute();
            this.oAddCorporateDialog.close();
            MessageToast.show("Corporate created successfully");
            oModel.refresh();
          } catch (error) {
            console.log("Error creating corporate: ", error);
            MessageToast.show(`Error creating corporate: ${error.message}`);
          }
        },

        async onEditCorporate(oEvent) {
          const oContext = oEvent
            .getSource()
            .getBindingContext("collabsphereModel");
          const oData = oContext.getObject();

          if (!this.oEditCorporateDialog) {
            this.oEditCorporateDialog = await Fragment.load({
              id: "editCorporateDialog",
              name: "comcollabspheresettings.fragment.EditCorporateDialog",
              controller: this,
            });
            this.getView().addDependent(this.oEditCorporateDialog);
          }

          // Remember which corporate this dialog is editing, and seed the
          // controls with its current values (read back live at save time).
          this.sEditCorporateId = oData.ID;
          Fragment.byId("editCorporateDialog", "editCorporateNameInput").setValue(
            oData.corporateName,
          );
          Fragment.byId("editCorporateDialog", "editCorporateURLInput").setValue(
            oData.corporateURL,
          );
          Fragment.byId("editCorporateDialog", "editCorporateSwitch").setState(
            oData.activeStatus === true,
          );

          this.oEditCorporateDialog.open();
        },

        async onSaveEditCorporate() {
          const oModel = this.getOwnerComponent().getModel("collabsphereModel");
          const sCorporateName = Fragment.byId(
            "editCorporateDialog",
            "editCorporateNameInput",
          ).getValue();
          const sCorporateURL = Fragment.byId(
            "editCorporateDialog",
            "editCorporateURLInput",
          ).getValue();
          const bActiveStatus = Fragment.byId(
            "editCorporateDialog",
            "editCorporateSwitch",
          ).getState();

          try {
            const oAction = oModel.bindContext("/updateCorporate(...)");
            oAction.setParameter("data", {
              ID: this.sEditCorporateId,
              corporateName: sCorporateName,
              corporateURL: sCorporateURL,
              activeStatus: bActiveStatus,
            });
            await oAction.execute();
            this.oEditCorporateDialog.close();
            MessageToast.show("Corporate updated successfully");
            oModel.refresh();
          } catch (error) {
            console.log("Error updating corporate: ", error);
            MessageToast.show(`Error updating corporate: ${error.message}`);
          }
        },

        onCancelEditCorporate() {
          this.oEditCorporateDialog.close();
        },

        onDeleteCorporate(oEvent) {
          const oContext = oEvent
            .getSource()
            .getBindingContext("collabsphereModel");

          MessageBox.confirm(
            "Are you sure you want to delete this corporate?",
            {
              title: "Delete Corporate",
              onClose: async (sAction) => {
                if (sAction !== MessageBox.Action.OK) {
                  return;
                }
                try {
                  await oContext.delete();
                  MessageToast.show("Corporate deleted successfully");
                } catch (error) {
                  console.log("Error deleting corporate: ", error);
                  MessageToast.show(
                    `Error deleting corporate: ${error.message}`,
                  );
                }
              },
            },
          );
        },

        // Client

        async onAddClient() {
          if (!this.oAddClientDialog) {
            this.oAddClientDialog = await Fragment.load({
              id: "addClientDialog",
              name: "comcollabspheresettings.fragment.AddClientDialog",
              controller: this,
            });
            this.getView().addDependent(this.oAddClientDialog);
          }
          // The dialog instance is cached and reused, so clear out whatever
          // was left over from the last time it was opened.
          Fragment.byId("addClientDialog", "clientFirstNameInput").setValue("");
          Fragment.byId("addClientDialog", "clientLastNameInput").setValue("");
          Fragment.byId("addClientDialog", "clientEmailInput").setValue("");
          Fragment.byId(
            "addClientDialog",
            "clientCorporateComboBox",
          ).setSelectedKey("");
          this.oAddClientDialog.open();
        },

        onCancelCreateClient() {
          this.oAddClientDialog.close();
        },

        async onCreateClient() {
          const sFirstName = Fragment.byId(
            "addClientDialog",
            "clientFirstNameInput",
          ).getValue();
          const sLastName = Fragment.byId(
            "addClientDialog",
            "clientLastNameInput",
          ).getValue();
          const sEmail = Fragment.byId(
            "addClientDialog",
            "clientEmailInput",
          ).getValue();
          const sCorporateID = Fragment.byId(
            "addClientDialog",
            "clientCorporateComboBox",
          ).getSelectedKey();

          const oModel = this.getOwnerComponent().getModel("collabsphereModel");
          try {
            const oAction = oModel.bindContext("/createClient(...)");
            oAction.setParameter("data", {
              clientFirstName: sFirstName,
              clientLastName: sLastName,
              clientEmail: sEmail,
              corporateID: sCorporateID,
            });
            await oAction.execute();
            this.oAddClientDialog.close();
            MessageToast.show("Client created successfully");
            oModel.refresh();
          } catch (error) {
            console.log("Error creating client: ", error);
            MessageToast.show(`Error creating client: ${error.message}`);
          }
        },

        async onEditClient(oEvent) {
          const oContext = oEvent
            .getSource()
            .getBindingContext("collabsphereModel");
          // corporate_ID is never used in any binding on the Client table
          // (only corporate/corporateName is), so the model never
          // auto-$selects it. requestObject() alone only returns
          // properties already selected/cached - request it by its own
          // path to force that specific fetch.
          const [oData, sCorporateID] = await Promise.all([
            oContext.requestObject(),
            oContext.requestObject("corporate_ID"),
          ]);

          if (!this.oEditClientDialog) {
            this.oEditClientDialog = await Fragment.load({
              id: "editClientDialog",
              name: "comcollabspheresettings.fragment.EditClientDialog",
              controller: this,
            });
            this.getView().addDependent(this.oEditClientDialog);
          }

          this.sEditClientId = oData.ID;
          Fragment.byId("editClientDialog", "editClientFirstNameInput").setValue(
            oData.clientFirstName,
          );
          Fragment.byId("editClientDialog", "editClientLastNameInput").setValue(
            oData.clientLastName,
          );
          Fragment.byId("editClientDialog", "editClientEmailInput").setValue(
            oData.clientEmail,
          );

          const oCorporateComboBox = Fragment.byId(
            "editClientDialog",
            "editClientCorporateComboBox",
          );
          await this._waitForComboBoxItems(oCorporateComboBox);
          oCorporateComboBox.setSelectedKey(sCorporateID || "");

          Fragment.byId("editClientDialog", "editClientSwitch").setState(
            oData.activeStatus === true,
          );

          this.oEditClientDialog.open();
        },

        async onSaveEditClient() {
          const oModel = this.getOwnerComponent().getModel("collabsphereModel");
          const sFirstName = Fragment.byId(
            "editClientDialog",
            "editClientFirstNameInput",
          ).getValue();
          const sLastName = Fragment.byId(
            "editClientDialog",
            "editClientLastNameInput",
          ).getValue();
          const sEmail = Fragment.byId(
            "editClientDialog",
            "editClientEmailInput",
          ).getValue();
          const sCorporateID = Fragment.byId(
            "editClientDialog",
            "editClientCorporateComboBox",
          ).getSelectedKey();
          const bActiveStatus = Fragment.byId(
            "editClientDialog",
            "editClientSwitch",
          ).getState();

          try {
            const oAction = oModel.bindContext("/updateClient(...)");
            oAction.setParameter("data", {
              ID: this.sEditClientId,
              clientFirstName: sFirstName,
              clientLastName: sLastName,
              clientEmail: sEmail,
              corporateID: sCorporateID,
              activeStatus: bActiveStatus,
            });
            await oAction.execute();
            this.oEditClientDialog.close();
            MessageToast.show("Client updated successfully");
            oModel.refresh();
          } catch (error) {
            console.log("Error updating client: ", error);
            MessageToast.show(`Error updating client: ${error.message}`);
          }
        },

        onCancelEditClient() {
          this.oEditClientDialog.close();
        },

        onDeleteClient(oEvent) {
          const oContext = oEvent
            .getSource()
            .getBindingContext("collabsphereModel");

          MessageBox.confirm("Are you sure you want to delete this client?", {
            title: "Delete Client",
            onClose: async (sAction) => {
              if (sAction !== MessageBox.Action.OK) {
                return;
              }
              try {
                await oContext.delete();
                MessageToast.show("Client deleted successfully");
              } catch (error) {
                console.log("Error deleting client: ", error);
                MessageToast.show(`Error deleting client: ${error.message}`);
              }
            },
          });
        },
      },
    );
  },
);
