sap.ui.define(
  ["sap/ui/core/mvc/Controller", "sap/m/MessageToast"],
  (Controller, MessageToast) => {
    "use strict";

    return Controller.extend(
      "comcollabspheresettings.controller.ManageCollabsphereSettings",
      {
        onConfigurationTilePress() {
          this.getOwnerComponent()
            .getRouter()
            .navTo("RouteManageCollabsphereConfiguration");
        },

        onCorporateClientTilePress() {
          this.getOwnerComponent()
            .getRouter()
            .navTo("RouteManageCorporateClientConfiguration");
        },

        onProjectManagementTilePress() {
          this.getOwnerComponent()
            .getRouter()
            .navTo("RouteManageProjectConfiguration");
        },

        onTaskManagementTilePress() {
          MessageToast.show("Task Management is coming soon");
        },

        onCollabsphereVisualTilePress() {
          MessageToast.show("Collabsphere Visual is coming soon");
        },
      },
    );
  },
);
