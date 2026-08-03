sap.ui.define(
  [
    "sap/ui/core/mvc/Controller",
    "sap/ui/core/Fragment",
    "sap/m/MessageToast",
    "sap/m/MessageBox",
    "sap/m/Dialog",
    "sap/ui/model/Filter",
    "sap/ui/model/FilterOperator",
  ],
  (
    Controller,
    Fragment,
    MessageToast,
    MessageBox,
    Dialog,
    Filter,
    FilterOperator,
  ) => {
    "use strict";

    return Controller.extend(
      "comcollabspheresettings.controller.ManageProjectConfiguration",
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

          // Pending/Approved/Rejected are a best guess for the backend's
          // "approvalStatus" enum member names - used for both Project's
          // own approvedStatus and ProjectApprover's approvalStatus.
          formatApprovalStatusState: function (sStatus) {
            if (sStatus === "Approved") {
              return "Success";
            }
            if (sStatus === "Rejected") {
              return "Error";
            }
            return "Warning";
          },

          formatApprovalStatusIcon: function (sStatus) {
            if (sStatus === "Approved") {
              return "sap-icon://status-positive";
            }
            if (sStatus === "Rejected") {
              return "sap-icon://status-negative";
            }
            return "sap-icon://pending";
          },
        },

        onSideNavigationToggle(oEvent) {
          const oSideNavigation = this.byId("projectSideNavigation");
          oSideNavigation.getExpanded()
            ? oSideNavigation.setExpanded(false)
            : oSideNavigation.setExpanded(true);
        },

        onNavigationItemPress(oEvent) {
          const oKey = oEvent.getParameter("item").getKey();
          this.byId("projectPage").setVisible(oKey === "Project");
          this.byId("clientAssignationPage").setVisible(
            oKey === "ClientAssignation",
          );
          this.byId("projectApprovalPage").setVisible(
            oKey === "ProjectApproval",
          );
          this.byId("teamAssignationPage").setVisible(
            oKey === "TeamAssignation",
          );
        },

        onNavigateHome() {
          this.getOwnerComponent()
            .getRouter()
            .navTo("RouteManageCollabsphereSettings");
        },

        // ComboBoxes bound to an OData list load their items asynchronously.
        // requestContexts() resolves immediately if data is already cached,
        // and properly awaits a fresh fetch otherwise.
        async _waitForComboBoxItems(oComboBox) {
          const oBinding = oComboBox.getBinding("items");
          if (!oBinding) {
            return;
          }
          await oBinding.requestContexts();
        },

        // Formats a JS Date as "YYYY-MM-DD" for Edm.Date action parameters -
        // these go through a plain JS payload object (not a model-bound
        // property), so there's no automatic type conversion to rely on.
        _formatDateForBackend(oDate) {
          if (!oDate) {
            return null;
          }
          const sYear = oDate.getFullYear();
          const sMonth = String(oDate.getMonth() + 1).padStart(2, "0");
          const sDay = String(oDate.getDate()).padStart(2, "0");
          return `${sYear}-${sMonth}-${sDay}`;
        },

        // Project

        async onAddProject() {
          if (!this.oAddProjectDialog) {
            this.oAddProjectDialog = await Fragment.load({
              id: "addProjectDialog",
              name: "comcollabspheresettings.fragment.AddProjectDialog",
              controller: this,
            });
            this.getView().addDependent(this.oAddProjectDialog);
          }
          // The dialog instance is cached and reused, so clear out whatever
          // was left over from the last time it was opened.
          Fragment.byId("addProjectDialog", "projectTitleInput").setValue("");
          Fragment.byId("addProjectDialog", "projectDescriptionInput").setValue(
            "",
          );
          Fragment.byId("addProjectDialog", "projectStartDatePicker").setDateValue(
            null,
          );
          Fragment.byId("addProjectDialog", "projectEndDatePicker").setDateValue(
            null,
          );
          Fragment.byId("addProjectDialog", "projectBudgetInput").setValue("");
          Fragment.byId(
            "addProjectDialog",
            "projectCorporateComboBox",
          ).setSelectedKey("");
          this.oAddProjectDialog.open();
        },

        onCancelCreateProject() {
          this.oAddProjectDialog.close();
        },

        async onCreateProject() {
          const sTitle = Fragment.byId(
            "addProjectDialog",
            "projectTitleInput",
          ).getValue();
          const sDescription = Fragment.byId(
            "addProjectDialog",
            "projectDescriptionInput",
          ).getValue();
          const oStartDate = Fragment.byId(
            "addProjectDialog",
            "projectStartDatePicker",
          ).getDateValue();
          const oEndDate = Fragment.byId(
            "addProjectDialog",
            "projectEndDatePicker",
          ).getDateValue();
          const sBudget = Fragment.byId(
            "addProjectDialog",
            "projectBudgetInput",
          ).getValue();
          const sCorporateID = Fragment.byId(
            "addProjectDialog",
            "projectCorporateComboBox",
          ).getSelectedKey();

          const oModel = this.getOwnerComponent().getModel("collabsphereModel");
          try {
            const oAction = oModel.bindContext("/createProject(...)");
            oAction.setParameter("data", {
              title: sTitle,
              description: sDescription,
              startDate: this._formatDateForBackend(oStartDate),
              endDate: this._formatDateForBackend(oEndDate),
              budget: parseFloat(sBudget) || 0,
              corporateID: sCorporateID,
            });
            await oAction.execute();
            this.oAddProjectDialog.close();
            MessageToast.show("Project created successfully");
            oModel.refresh();
          } catch (error) {
            console.log("Error creating project: ", error);
            MessageToast.show(`Error creating project: ${error.message}`);
          }
        },

        async onEditProject(oEvent) {
          const oContext = oEvent
            .getSource()
            .getBindingContext("collabsphereModel");
          // corporate_ID is never used in any binding on the Project table
          // (only corporate/corporateName is), so the model never
          // auto-$selects it - request it by its own path to force the fetch.
          const [oData, sCorporateID] = await Promise.all([
            oContext.requestObject(),
            oContext.requestObject("corporate_ID"),
          ]);

          if (!this.oEditProjectDialog) {
            this.oEditProjectDialog = await Fragment.load({
              id: "editProjectDialog",
              name: "comcollabspheresettings.fragment.EditProjectDialog",
              controller: this,
            });
            this.getView().addDependent(this.oEditProjectDialog);
          }

          this.sEditProjectId = oData.ID;
          Fragment.byId("editProjectDialog", "editProjectTitleInput").setValue(
            oData.title,
          );
          Fragment.byId(
            "editProjectDialog",
            "editProjectDescriptionInput",
          ).setValue(oData.description);
          Fragment.byId(
            "editProjectDialog",
            "editProjectStartDatePicker",
          ).setDateValue(oData.startDate);
          Fragment.byId(
            "editProjectDialog",
            "editProjectEndDatePicker",
          ).setDateValue(oData.endDate);
          Fragment.byId("editProjectDialog", "editProjectBudgetInput").setValue(
            oData.budget,
          );
          Fragment.byId(
            "editProjectDialog",
            "editProjectApprovalStatusSelect",
          ).setSelectedKey(oData.approvedStatus || "Pending");
          Fragment.byId("editProjectDialog", "editProjectSwitch").setState(
            oData.activeStatus === true,
          );

          const oCorporateComboBox = Fragment.byId(
            "editProjectDialog",
            "editProjectCorporateComboBox",
          );
          await this._waitForComboBoxItems(oCorporateComboBox);
          oCorporateComboBox.setSelectedKey(sCorporateID || "");

          this.oEditProjectDialog.open();
        },

        async onSaveEditProject() {
          const oModel = this.getOwnerComponent().getModel("collabsphereModel");
          const sTitle = Fragment.byId(
            "editProjectDialog",
            "editProjectTitleInput",
          ).getValue();
          const sDescription = Fragment.byId(
            "editProjectDialog",
            "editProjectDescriptionInput",
          ).getValue();
          const oStartDate = Fragment.byId(
            "editProjectDialog",
            "editProjectStartDatePicker",
          ).getDateValue();
          const oEndDate = Fragment.byId(
            "editProjectDialog",
            "editProjectEndDatePicker",
          ).getDateValue();
          const sBudget = Fragment.byId(
            "editProjectDialog",
            "editProjectBudgetInput",
          ).getValue();
          const sCorporateID = Fragment.byId(
            "editProjectDialog",
            "editProjectCorporateComboBox",
          ).getSelectedKey();
          const sApprovalStatus = Fragment.byId(
            "editProjectDialog",
            "editProjectApprovalStatusSelect",
          ).getSelectedKey();
          const bActiveStatus = Fragment.byId(
            "editProjectDialog",
            "editProjectSwitch",
          ).getState();

          try {
            const oAction = oModel.bindContext("/updateProject(...)");
            oAction.setParameter("data", {
              ID: this.sEditProjectId,
              title: sTitle,
              description: sDescription,
              startDate: this._formatDateForBackend(oStartDate),
              endDate: this._formatDateForBackend(oEndDate),
              budget: parseFloat(sBudget) || 0,
              corporateID: sCorporateID,
              approvedStatus: sApprovalStatus,
              activeStatus: bActiveStatus,
            });
            await oAction.execute();
            this.oEditProjectDialog.close();
            MessageToast.show("Project updated successfully");
            oModel.refresh();
          } catch (error) {
            console.log("Error updating project: ", error);
            MessageToast.show(`Error updating project: ${error.message}`);
          }
        },

        onCancelEditProject() {
          this.oEditProjectDialog.close();
        },

        onDeleteProject(oEvent) {
          const oContext = oEvent
            .getSource()
            .getBindingContext("collabsphereModel");
          const sProjectId = oContext.getObject().ID;

          MessageBox.confirm("Are you sure you want to delete this project?", {
            title: "Delete Project",
            onClose: async (sAction) => {
              if (sAction !== MessageBox.Action.OK) {
                return;
              }
              const oModel = this.getOwnerComponent().getModel(
                "collabsphereModel",
              );
              try {
                const oAction = oModel.bindContext("/deleteProject(...)");
                oAction.setParameter("ID", sProjectId);
                await oAction.execute();
                MessageToast.show("Project deleted successfully");
                oModel.refresh();
              } catch (error) {
                console.log("Error deleting project: ", error);
                MessageToast.show(`Error deleting project: ${error.message}`);
              }
            },
          });
        },

        // Client Assignation

        async onAddClientAssignment() {
          if (!this.oAddClientAssignmentDialog) {
            this.oAddClientAssignmentDialog = await Fragment.load({
              id: "addClientAssignmentDialog",
              name: "comcollabspheresettings.fragment.AddClientAssignmentDialog",
              controller: this,
            });
            this.getView().addDependent(this.oAddClientAssignmentDialog);
          }
          Fragment.byId(
            "addClientAssignmentDialog",
            "clientAssignmentProjectComboBox",
          ).setSelectedKey("");
          const oClientsMultiComboBox = Fragment.byId(
            "addClientAssignmentDialog",
            "clientAssignmentClientsMultiComboBox",
          );
          oClientsMultiComboBox.setSelectedKeys([]);
          oClientsMultiComboBox.setEnabled(false);
          const oClientsBinding = oClientsMultiComboBox.getBinding("items");
          if (oClientsBinding) {
            oClientsBinding.filter([]);
          }
          this.sClientAssignmentCorporateID = null;
          this.oAddClientAssignmentDialog.open();
        },

        // A project belongs to exactly one corporate, so once it's picked the
        // client list narrows down to that corporate's own clients only.
        async onClientAssignmentProjectChange(oEvent) {
          const oComboBox = oEvent.getSource();
          const oClientsMultiComboBox = Fragment.byId(
            "addClientAssignmentDialog",
            "clientAssignmentClientsMultiComboBox",
          );
          const oSelectedItem = oComboBox.getSelectedItem();
          if (!oSelectedItem) {
            oClientsMultiComboBox.setEnabled(false);
            return;
          }

          const oProjectContext = oSelectedItem.getBindingContext(
            "collabsphereModel",
          );
          // corporate_ID is never used in any binding on this ComboBox (only
          // title is), so the model never auto-$selects it.
          const sCorporateID = await oProjectContext.requestObject(
            "corporate_ID",
          );
          this.sClientAssignmentCorporateID = sCorporateID;

          oClientsMultiComboBox.setSelectedKeys([]);
          const oClientsBinding = oClientsMultiComboBox.getBinding("items");
          oClientsBinding.filter(
            new Filter("corporate_ID", FilterOperator.EQ, sCorporateID),
          );
          oClientsMultiComboBox.setEnabled(true);
        },

        onCancelClientAssignment() {
          this.oAddClientAssignmentDialog.close();
        },

        async onSaveClientAssignment() {
          const sProjectID = Fragment.byId(
            "addClientAssignmentDialog",
            "clientAssignmentProjectComboBox",
          ).getSelectedKey();
          const aClientIDs = Fragment.byId(
            "addClientAssignmentDialog",
            "clientAssignmentClientsMultiComboBox",
          ).getSelectedKeys();

          if (!sProjectID || aClientIDs.length === 0) {
            MessageToast.show("Select a project and at least one client");
            return;
          }

          const oModel = this.getOwnerComponent().getModel("collabsphereModel");
          try {
            const oAction = oModel.bindContext("/createProjectClient(...)");
            oAction.setParameter("data", {
              projectID: sProjectID,
              corporateID: this.sClientAssignmentCorporateID,
              clientID: aClientIDs,
            });
            await oAction.execute();
            this.oAddClientAssignmentDialog.close();
            MessageToast.show("Clients assigned successfully");
            this.byId("projectClientsTable").getBinding("items").refresh();
          } catch (error) {
            console.log("Error assigning clients: ", error);
            MessageToast.show(`Error assigning clients: ${error.message}`);
          }
        },

        onDeleteClientAssignment(oEvent) {
          const oContext = oEvent
            .getSource()
            .getBindingContext("collabsphereModel");
          MessageBox.confirm(
            "Remove this client assignment from the project?",
            {
              title: "Remove Client Assignment",
              onClose: async (sAction) => {
                if (sAction !== MessageBox.Action.OK) {
                  return;
                }
                try {
                  await oContext.delete();
                  MessageToast.show("Client assignment removed successfully");
                } catch (error) {
                  console.log("Error removing client assignment: ", error);
                  MessageToast.show(
                    `Error removing client assignment: ${error.message}`,
                  );
                }
              },
            },
          );
        },

        // Project Approval

        async onAddApproverAssignment() {
          if (!this.oAddApproverAssignmentDialog) {
            this.oAddApproverAssignmentDialog = await Fragment.load({
              id: "addApproverAssignmentDialog",
              name: "comcollabspheresettings.fragment.AddApproverAssignmentDialog",
              controller: this,
            });
            this.getView().addDependent(this.oAddApproverAssignmentDialog);
          }
          Fragment.byId(
            "addApproverAssignmentDialog",
            "approverAssignmentProjectComboBox",
          ).setSelectedKey("");
          Fragment.byId(
            "addApproverAssignmentDialog",
            "approverAssignmentEmployeesMultiComboBox",
          ).setSelectedKeys([]);
          this.oAddApproverAssignmentDialog.open();
        },

        onCancelApproverAssignment() {
          this.oAddApproverAssignmentDialog.close();
        },

        async onSaveApproverAssignment() {
          const sProjectID = Fragment.byId(
            "addApproverAssignmentDialog",
            "approverAssignmentProjectComboBox",
          ).getSelectedKey();
          const aApproverIDs = Fragment.byId(
            "addApproverAssignmentDialog",
            "approverAssignmentEmployeesMultiComboBox",
          ).getSelectedKeys();

          if (!sProjectID || aApproverIDs.length === 0) {
            MessageToast.show("Select a project and at least one approver");
            return;
          }

          const oModel = this.getOwnerComponent().getModel("collabsphereModel");
          try {
            const oAction = oModel.bindContext("/createProjectApprover(...)");
            oAction.setParameter("data", {
              projectID: sProjectID,
              approversData: aApproverIDs,
            });
            await oAction.execute();
            this.oAddApproverAssignmentDialog.close();
            MessageToast.show("Approvers assigned successfully");
            this.byId("projectApproversTable").getBinding("items").refresh();
          } catch (error) {
            console.log("Error assigning approvers: ", error);
            MessageToast.show(`Error assigning approvers: ${error.message}`);
          }
        },

        async onEditProjectApprover(oEvent) {
          const oContext = oEvent
            .getSource()
            .getBindingContext("collabsphereModel");
          // approver_ID/project_ID are never used in any binding on this
          // table (only approver/fullName and project/title are) - request
          // them by their own path to force the fetch.
          const [sApproverID, sProjectID] = await Promise.all([
            oContext.requestObject("approver_ID"),
            oContext.requestObject("project_ID"),
          ]);
          const oData = oContext.getObject();

          if (!this.oEditProjectApproverDialog) {
            this.oEditProjectApproverDialog = await Fragment.load({
              id: "editProjectApproverDialog",
              name: "comcollabspheresettings.fragment.EditProjectApproverDialog",
              controller: this,
            });
            this.getView().addDependent(this.oEditProjectApproverDialog);
          }

          this.sEditApproverID = sApproverID;
          this.sEditApproverProjectID = sProjectID;
          Fragment.byId(
            "editProjectApproverDialog",
            "editApproverStatusSelect",
          ).setSelectedKey(oData.approvalStatus || "Pending");
          Fragment.byId(
            "editProjectApproverDialog",
            "editApproverCommentInput",
          ).setValue(oData.comment || "");

          this.oEditProjectApproverDialog.open();
        },

        onCancelProjectApproverDecision() {
          this.oEditProjectApproverDialog.close();
        },

        async onSaveProjectApproverDecision() {
          const sApprovalStatus = Fragment.byId(
            "editProjectApproverDialog",
            "editApproverStatusSelect",
          ).getSelectedKey();
          const sComment = Fragment.byId(
            "editProjectApproverDialog",
            "editApproverCommentInput",
          ).getValue();

          const oModel = this.getOwnerComponent().getModel("collabsphereModel");
          try {
            const oAction = oModel.bindContext("/updateProjectApprover(...)");
            oAction.setParameter("data", {
              projectID: this.sEditApproverProjectID,
              approversData: [
                {
                  approverID: this.sEditApproverID,
                  approvalStatus: sApprovalStatus,
                  comment: sComment,
                },
              ],
              comment: sComment,
            });
            await oAction.execute();
            this.oEditProjectApproverDialog.close();
            MessageToast.show("Approval updated successfully");
            this.byId("projectApproversTable").getBinding("items").refresh();
          } catch (error) {
            console.log("Error updating approval: ", error);
            MessageToast.show(`Error updating approval: ${error.message}`);
          }
        },

        onDeleteApproverAssignment(oEvent) {
          const oContext = oEvent
            .getSource()
            .getBindingContext("collabsphereModel");
          MessageBox.confirm("Remove this approver from the project?", {
            title: "Remove Approver",
            onClose: async (sAction) => {
              if (sAction !== MessageBox.Action.OK) {
                return;
              }
              try {
                await oContext.delete();
                MessageToast.show("Approver removed successfully");
              } catch (error) {
                console.log("Error removing approver: ", error);
                MessageToast.show(`Error removing approver: ${error.message}`);
              }
            },
          });
        },

        // Team Assignation

        async onAddTeamAssignment() {
          if (!this.oAddTeamAssignmentDialog) {
            this.oAddTeamAssignmentDialog = await Fragment.load({
              id: "addTeamAssignmentDialog",
              name: "comcollabspheresettings.fragment.AddTeamAssignmentDialog",
              controller: this,
            });
            this.getView().addDependent(this.oAddTeamAssignmentDialog);
          }
          Fragment.byId(
            "addTeamAssignmentDialog",
            "teamAssignmentProjectComboBox",
          ).setSelectedKey("");
          Fragment.byId(
            "addTeamAssignmentDialog",
            "teamAssignmentEmployeesMultiComboBox",
          ).setSelectedKeys([]);
          this.oAddTeamAssignmentDialog.open();
        },

        onCancelTeamAssignment() {
          this.oAddTeamAssignmentDialog.close();
        },

        async onSaveTeamAssignment() {
          const sProjectID = Fragment.byId(
            "addTeamAssignmentDialog",
            "teamAssignmentProjectComboBox",
          ).getSelectedKey();
          const aEmployeeIDs = Fragment.byId(
            "addTeamAssignmentDialog",
            "teamAssignmentEmployeesMultiComboBox",
          ).getSelectedKeys();

          if (!sProjectID || aEmployeeIDs.length === 0) {
            MessageToast.show("Select a project and at least one employee");
            return;
          }

          const oModel = this.getOwnerComponent().getModel("collabsphereModel");
          try {
            // createProjectTeam initializes a project's team; once one
            // exists, further additions go through addProjectTeamMember
            // instead. The main table isn't scoped to one project anymore,
            // so check directly whether this project already has a team.
            const oCheckBinding = oModel.bindList(
              "/collabSphereProjectTeam",
              null,
              null,
              new Filter("project_ID", FilterOperator.EQ, sProjectID),
            );
            const aExisting = await oCheckBinding.requestContexts();
            const bTeamExists = aExisting.length > 0;

            const oAction = oModel.bindContext(
              bTeamExists
                ? "/addProjectTeamMember(...)"
                : "/createProjectTeam(...)",
            );
            oAction.setParameter("data", {
              projectID: sProjectID,
              employeeID: aEmployeeIDs,
            });
            await oAction.execute();
            this.oAddTeamAssignmentDialog.close();
            MessageToast.show("Team members assigned successfully");
            this.byId("projectTeamTable").getBinding("items").refresh();
          } catch (error) {
            console.log("Error assigning team members: ", error);
            MessageToast.show(
              `Error assigning team members: ${error.message}`,
            );
          }
        },

        onDeleteTeamAssignment(oEvent) {
          const oContext = oEvent
            .getSource()
            .getBindingContext("collabsphereModel");
          MessageBox.confirm("Remove this team member from the project?", {
            title: "Remove Team Member",
            onClose: async (sAction) => {
              if (sAction !== MessageBox.Action.OK) {
                return;
              }
              try {
                await oContext.delete();
                MessageToast.show("Team member removed successfully");
              } catch (error) {
                console.log("Error removing team member: ", error);
                MessageToast.show(
                  `Error removing team member: ${error.message}`,
                );
              }
            },
          });
        },
      },
    );
  },
);
