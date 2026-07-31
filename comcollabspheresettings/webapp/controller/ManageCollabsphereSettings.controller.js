sap.ui.define(
  ["sap/ui/core/mvc/Controller"],
  (Controller) => {
    "use strict";

    return Controller.extend(
      "comcollabspheresettings.controller.ManageCollabsphereSettings",
      {
        onConfigurationTilePress() {
          this.getOwnerComponent()
            .getRouter()
            .navTo("RouteManageCollabsphereConfiguration");
        },
      },
    );
  },
);
