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
      "comcollabspheresettings.controller.ManageCollabsphereSettings",
      {
        onInit() {
          this.onLoadData();
        },

        async onLoadData() {
          //Load the Department Data
          // const oDepartmentModel = new JSONModel();
          // await oDepartmentModel.loadData("model/departments.json", null, true);
          // this.getOwnerComponent().setModel(
          //   oDepartmentModel,
          //   "departmentModel",
          // );
        },

        formatter: {
          formatActiveStatus: function (oStatus) {
            if (oStatus === "Yes" || oStatus === true) {
              return "Active";
            }
            return "Inactive";
          },

          formatEmployeeStatusText: function (oStatus) {
            return oStatus === "Yes" || oStatus === true
              ? "Active"
              : "Inactive";
          },

          formatEmployeeStatusState: function (oStatus) {
            return oStatus === "Yes" || oStatus === true ? "Success" : "Error";
          },

          formatEmployeeStatusIcon: function (oStatus) {
            return oStatus === "Yes" || oStatus === true
              ? "sap-icon://status-positive"
              : "sap-icon://status-negative";
          },
        },

        // ComboBoxes bound to an OData list load their items asynchronously.
        // Calling setSelectedKey() before that list has arrived silently
        // does nothing, since there's no matching Item yet to select.
        async _waitForComboBoxItems(oComboBox) {
          if (oComboBox.getItems().length > 0) {
            return;
          }
          const oBinding = oComboBox.getBinding("items");
          if (!oBinding) {
            return;
          }
          await new Promise((resolve) => {
            oBinding.attachEventOnce("dataReceived", resolve);
          });
        },

        async onSideNavigationToggle(oEvent) {
          const oSideNavigation = this.byId("sideNavigation");
          oSideNavigation.getExpanded()
            ? oSideNavigation.setExpanded(false)
            : oSideNavigation.setExpanded(true);
        },

        async onNavigationItemPress(oEvent) {
          const oKey = oEvent.getParameter("item").getKey();
          this.byId("departmentPage").setVisible(oKey === "Department");
          this.byId("employeePositionPage").setVisible(
            oKey === "EmployeePosition",
          );
          this.byId("employeePage").setVisible(oKey === "Employee");
        },

        async onAddDepartment() {
          if (!this.oAddDepartmentDialog) {
            this.oAddDepartmentDialog = await Fragment.load({
              id: "addDepartmentDialog",
              name: "comcollabspheresettings.fragment.AddDepartmentDialog",
              controller: this,
            });
            this.getView().addDependent(this.oAddDepartmentDialog);
          }
          this.oAddDepartmentDialog.open();
        },

        async onCancelDepartment() {
          this.oAddDepartmentDialog.close();
        },

        async onCreateDepartment() {
          // Get the input values
          const oDepartmentName = Fragment.byId(
            "addDepartmentDialog",
            "departmentNameInput",
          ).getValue();
          const oModel = this.getOwnerComponent().getModel("collabsphereModel");
          try {
            const oAction = oModel.bindContext("/createDepartment(...)");
            const payload = {
              departmentName: oDepartmentName,
            };
            oAction.setParameter("data", payload);
            await oAction.execute();
            this.oAddDepartmentDialog.close();
            MessageToast.show("Department created successfully");
            oModel.refresh();
          } catch (error) {
            console.log("Error creating department: ", error);
            MessageToast.show(`Error creating department: ${error.message}`);
          }
        },

        async onEditDepartment(oEvent) {
          const oContext = oEvent
            .getSource()
            .getBindingContext("collabsphereModel");
          const oData = oContext.getObject();

          if (!this.oEditDepartmentDialog) {
            this.oEditDepartmentDialog = await Fragment.load({
              id: "editDepartmentDialog",
              name: "comcollabspheresettings.fragment.EditDepartmentDialog",
              controller: this,
            });
            this.getView().addDependent(this.oEditDepartmentDialog);
          }

          // Remember which department this dialog is editing, and seed the
          // controls with its current values (read back live at save time).
          this.sEditDepartmentId = oData.ID;
          Fragment.byId("editDepartmentDialog", "editDepartmentInput").setValue(
            oData.departmentName,
          );
          Fragment.byId(
            "editDepartmentDialog",
            "editDepartmentSwitch",
          ).setState(oData.activeStatus === true);

          this.oEditDepartmentDialog.open();
        },

        async onSaveEditDepartment() {
          const oModel = this.getOwnerComponent().getModel("collabsphereModel");
          const sDepartmentName = Fragment.byId(
            "editDepartmentDialog",
            "editDepartmentInput",
          ).getValue();
          const bActiveStatus = Fragment.byId(
            "editDepartmentDialog",
            "editDepartmentSwitch",
          ).getState();

          try {
            const oAction = oModel.bindContext("/updateDepartment(...)");
            oAction.setParameter("data", {
              ID: this.sEditDepartmentId,
              departmentName: sDepartmentName,
              activeStatus: bActiveStatus,
            });
            await oAction.execute();
            this.oEditDepartmentDialog.close();
            MessageToast.show("Department updated successfully");
            oModel.refresh();
          } catch (error) {
            console.log("Error saving department: ", error);
            MessageToast.show(`Error saving department: ${error.message}`);
          }
        },

        async onCancelEditDepartment() {
          this.oEditDepartmentDialog.close();
        },

        onDeleteDepartment(oEvent) {
          const oContext = oEvent
            .getSource()
            .getBindingContext("collabsphereModel");

          MessageBox.confirm(
            "Are you sure you want to delete this department?",
            {
              title: "Delete Department",
              onClose: async (sAction) => {
                if (sAction !== MessageBox.Action.OK) {
                  return;
                }
                try {
                  await oContext.delete();
                  MessageToast.show("Department deleted successfully");
                } catch (error) {
                  console.log("Error deleting department: ", error);
                  MessageToast.show(
                    `Error deleting department: ${error.message}`,
                  );
                }
              },
            },
          );
        },

        // Employee Position

        async onAddEmployeePosition(oEvent) {
          if (!this.oEmployeePositionCreateDialog) {
            this.oEmployeePositionCreateDialog = await Fragment.load({
              id: "createEmployeePositionDialog",
              name: "comcollabspheresettings.fragment.AddEmployeePositionDialog",
              controller: this,
            });
            this.getView().addDependent(this.oEmployeePositionCreateDialog);
          }
          this.oEmployeePositionCreateDialog.open();
        },

        async onCreateEmployeePosition(oEvent) {
          const oEmployeePositionInput = Fragment.byId(
            "createEmployeePositionDialog",
            "positionCreation",
          ).getValue();
          const oDepartmentID = Fragment.byId(
            "createEmployeePositionDialog",
            "positionDepartmentComboBox",
          ).getSelectedKey();

          const oModel = this.getOwnerComponent().getModel("collabsphereModel");
          const payload = {
            positionName: oEmployeePositionInput,
            departmentID: oDepartmentID,
          };
          try {
            const oContext = oModel.bindContext("/createEmployeePosition(...)");
            const oAction = oContext.setParameter("data", payload);
            await oAction.execute();
            this.oEmployeePositionCreateDialog.close();
            MessageToast.show(
              `Employee Position ${oEmployeePositionInput} Created Successfully`,
            );
            oModel.refresh();
          } catch (error) {
            MessageToast.show(
              `Error in Creating Employee Postion ${error.message}`,
            );
            console.log(`Error in Craeting Employee Position ${error}`);
          }
        },

        onDeleteEmployeePosition(oEvent) {
          const oContext = oEvent
            .getSource()
            .getBindingContext("collabsphereModel");

          MessageBox.confirm(
            "Are you sure you want to delete this employee position?",
            {
              title: "Delete Employee Position",
              onClose: async (sAction) => {
                if (sAction !== MessageBox.Action.OK) {
                  return;
                }
                try {
                  await oContext.delete();
                  MessageToast.show("Employee Position Deleted Successfully");
                } catch (error) {
                  console.log(`Error in Deleting Employee Position ${error}`);
                  MessageToast.show(
                    `Error in Deleting  Employee Position ${error.message}`,
                  );
                }
              },
            },
          );
        },

        async onEditEmployeePosition(oEvent) {
          const oContext = oEvent
            .getSource()
            .getBindingContext("collabsphereModel");
          // department_ID is never used in any binding on the Employee
          // Position table (only department/departmentName is), so the
          // model never auto-$selects it. requestObject() alone only
          // returns properties already selected/cached — it does NOT force
          // -fetch a property nothing has asked for yet. Requesting
          // "department_ID" by its own path forces that specific fetch.
          const [oData, sDepartmentID] = await Promise.all([
            oContext.requestObject(),
            oContext.requestObject("department_ID"),
          ]);

          if (!this.oEditEmployeePositionDialog) {
            this.oEditEmployeePositionDialog = await Fragment.load({
              id: "editEmployeePositionDialog",
              name: "comcollabspheresettings.fragment.EditEmployeePositionDialog",
              controller: this,
            });
            this.getView().addDependent(this.oEditEmployeePositionDialog);
          }

          this.sEditEmployeePositionId = oData.ID;
          Fragment.byId(
            "editEmployeePositionDialog",
            "editPositionNameInput",
          ).setValue(oData.positionName);

          const oDepartmentComboBox = Fragment.byId(
            "editEmployeePositionDialog",
            "editPositionDepartmentComboBox",
          );
          await this._waitForComboBoxItems(oDepartmentComboBox);
          oDepartmentComboBox.setSelectedKey(sDepartmentID || "");

          this.oEditEmployeePositionDialog.open();
        },

        async onSaveEditEmployeePosition() {
          const oModel = this.getOwnerComponent().getModel("collabsphereModel");
          const sPositionName = Fragment.byId(
            "editEmployeePositionDialog",
            "editPositionNameInput",
          ).getValue();
          const sDepartmentID = Fragment.byId(
            "editEmployeePositionDialog",
            "editPositionDepartmentComboBox",
          ).getSelectedKey();

          try {
            const oAction = oModel.bindContext("/updateEmployeePosition(...)");
            oAction.setParameter("data", {
              ID: this.sEditEmployeePositionId,
              positionName: sPositionName,
              // Cross-department roles (CEO, CTO, etc.) leave no department selected.
              departmentID: sDepartmentID || null,
            });
            await oAction.execute();
            this.oEditEmployeePositionDialog.close();
            MessageToast.show("Employee Position updated successfully");
            oModel.refresh();
          } catch (error) {
            console.log("Error updating employee position: ", error);
            MessageToast.show(
              `Error updating employee position: ${error.message}`,
            );
          }
        },

        async onCancelEditEmployeePosition() {
          this.oEditEmployeePositionDialog.close();
        },

        // Employee

        async onAddEmployee() {
          if (!this.oAddEmployeeDialog) {
            this.oAddEmployeeDialog = await Fragment.load({
              id: "addEmployeeDialog",
              name: "comcollabspheresettings.fragment.AddEmployeeDialog",
              controller: this,
            });
            this.getView().addDependent(this.oAddEmployeeDialog);
          }
          this.oAddEmployeeDialog.open();
        },

        async onCancelCreateEmployee() {
          this.oAddEmployeeDialog.close();
        },

        async onCreateEmployee() {
          const sFirstName = Fragment.byId(
            "addEmployeeDialog",
            "employeeFirstNameInput",
          ).getValue();
          const sLastName = Fragment.byId(
            "addEmployeeDialog",
            "employeeLastNameInput",
          ).getValue();
          const sEmail = Fragment.byId(
            "addEmployeeDialog",
            "employeeEmailInput",
          ).getValue();
          const sDepartmentID = Fragment.byId(
            "addEmployeeDialog",
            "employeeDepartmentComboBox",
          ).getSelectedKey();
          const sPositionID = Fragment.byId(
            "addEmployeeDialog",
            "employeePositionComboBox",
          ).getSelectedKey();

          const oModel = this.getOwnerComponent().getModel("collabsphereModel");
          try {
            const oAction = oModel.bindContext("/createEmployeeDetails(...)");
            oAction.setParameter("data", {
              firstName: sFirstName,
              lastName: sLastName,
              email: sEmail,
              department: sDepartmentID,
              position: sPositionID,
              // Resume upload isn't wired up yet; the backend only requires
              // the array to be present, not non-empty.
              resume: [],
            });
            await oAction.execute();
            this.oAddEmployeeDialog.close();
            MessageToast.show("Employee created successfully");
            oModel.refresh();
          } catch (error) {
            console.log("Error creating employee: ", error);
            MessageToast.show(`Error creating employee: ${error.message}`);
          }
        },

        async onEditEmployee(oEvent) {
          const oContext = oEvent
            .getSource()
            .getBindingContext("collabsphereModel");
          // department_ID/position_ID are never used in any binding on the
          // Employee table (only department/departmentName and
          // position/positionName are), so the model never auto-$selects
          // them. requestObject() alone only returns properties already
          // selected/cached — request each FK by its own path to force
          // that specific fetch.
          const [oData, sDepartmentID, sPositionID] = await Promise.all([
            oContext.requestObject(),
            oContext.requestObject("department_ID"),
            oContext.requestObject("position_ID"),
          ]);

          if (!this.oEditEmployeeDialog) {
            this.oEditEmployeeDialog = await Fragment.load({
              id: "editEmployeeDialog",
              name: "comcollabspheresettings.fragment.EditEmployeeDialog",
              controller: this,
            });
            this.getView().addDependent(this.oEditEmployeeDialog);
          }

          this.sEditEmployeeId = oData.ID;
          Fragment.byId(
            "editEmployeeDialog",
            "editEmployeeFirstNameInput",
          ).setValue(oData.firstName);
          Fragment.byId(
            "editEmployeeDialog",
            "editEmployeeLastNameInput",
          ).setValue(oData.lastName);
          Fragment.byId("editEmployeeDialog", "editEmployeeEmailInput").setValue(
            oData.email,
          );

          const oDepartmentComboBox = Fragment.byId(
            "editEmployeeDialog",
            "editEmployeeDepartmentComboBox",
          );
          const oPositionComboBox = Fragment.byId(
            "editEmployeeDialog",
            "editEmployeePositionComboBox",
          );
          await Promise.all([
            this._waitForComboBoxItems(oDepartmentComboBox),
            this._waitForComboBoxItems(oPositionComboBox),
          ]);
          oDepartmentComboBox.setSelectedKey(sDepartmentID || "");
          oPositionComboBox.setSelectedKey(sPositionID || "");

          this.oEditEmployeeDialog.open();
        },

        async onSaveEditEmployee() {
          const oModel = this.getOwnerComponent().getModel("collabsphereModel");
          const sFirstName = Fragment.byId(
            "editEmployeeDialog",
            "editEmployeeFirstNameInput",
          ).getValue();
          const sLastName = Fragment.byId(
            "editEmployeeDialog",
            "editEmployeeLastNameInput",
          ).getValue();
          const sEmail = Fragment.byId(
            "editEmployeeDialog",
            "editEmployeeEmailInput",
          ).getValue();
          const sDepartmentID = Fragment.byId(
            "editEmployeeDialog",
            "editEmployeeDepartmentComboBox",
          ).getSelectedKey();
          const sPositionID = Fragment.byId(
            "editEmployeeDialog",
            "editEmployeePositionComboBox",
          ).getSelectedKey();

          try {
            const oAction = oModel.bindContext("/editEmployeeDetails(...)");
            oAction.setParameter("data", {
              ID: this.sEditEmployeeId,
              firstName: sFirstName,
              lastName: sLastName,
              email: sEmail,
              department: sDepartmentID,
              position: sPositionID,
              resume: [],
            });
            await oAction.execute();
            this.oEditEmployeeDialog.close();
            MessageToast.show("Employee updated successfully");
            oModel.refresh();
          } catch (error) {
            console.log("Error updating employee: ", error);
            MessageToast.show(`Error updating employee: ${error.message}`);
          }
        },

        async onCancelEditEmployee() {
          this.oEditEmployeeDialog.close();
        },

        onDeleteEmployee(oEvent) {
          const oContext = oEvent
            .getSource()
            .getBindingContext("collabsphereModel");
          const sEmployeeId = oContext.getObject().ID;

          MessageBox.confirm(
            "Are you sure you want to delete this employee?",
            {
              title: "Delete Employee",
              onClose: async (sAction) => {
                if (sAction !== MessageBox.Action.OK) {
                  return;
                }
                const oModel = this.getOwnerComponent().getModel(
                  "collabsphereModel",
                );
                try {
                  const oAction = oModel.bindContext(
                    "/deleteEmployeeDetails(...)",
                  );
                  oAction.setParameter("ID", sEmployeeId);
                  await oAction.execute();
                  MessageToast.show("Employee deleted successfully");
                  oModel.refresh();
                } catch (error) {
                  console.log("Error deleting employee: ", error);
                  MessageToast.show(
                    `Error deleting employee: ${error.message}`,
                  );
                }
              },
            },
          );
        },
      },
    );
  },
);
