import {setDisabled} from '../../../morelord-core/scripts/ui/disabled-reason.js';
import { MODULE_ID } from "../constants.js";
import { CompendiumService } from "../services/compendium-service.js";
import { MorelordMarketplaceApp } from "./marketplace-app.js";
import { EntitlementService } from "../services/entitlement-service.js";

const { ApplicationV2, HandlebarsApplicationMixin } = foundry.applications.api;

export class MorelordMarketplaceSettingsApp extends HandlebarsApplicationMixin(ApplicationV2) {
  static DEFAULT_OPTIONS = {
    id: "morelord-marketplace-settings",
    classes: ["ml-window", "ml-marketplace-module", "ml-marketplace-settings-window"],
    tag: "section",
    window: {
      title: "Morelord Marketplace Settings",
      icon: "fa-solid fa-gears",
      resizable: true
    },
    position: {
      width: 800,
      height: 700
    },
    actions: {
      openDocumentation: MorelordMarketplaceApp.openDocumentation,
      save: MorelordMarketplaceSettingsApp.save,
      manageAccount: MorelordMarketplaceSettingsApp.manageAccount,
      refreshAccess: MorelordMarketplaceSettingsApp.refreshAccess
    }
  };

  static PARTS = {
    main: {
      template: `modules/${MODULE_ID}/templates/marketplace-settings.hbs`
    }
  };

  async _prepareContext(options) {
    const premium = EntitlementService.status();

    return {
      settings: {
        enablePriceVariance:game.settings.get(MODULE_ID,'enablePriceVariance'),
        buyRate: game.settings.get(MODULE_ID, "buyRate"),
        sellRate: game.settings.get(MODULE_ID, "sellRate"),
        enableSelling: game.settings.get(MODULE_ID, "enableSelling"),
        enableBuying: game.settings.get(MODULE_ID, "enableBuying"),
        enableLocations: game.settings.get(MODULE_ID, "enableLocations"),
        requireSellApproval: game.settings.get(MODULE_ID, "requireSellApproval"),
        requireBuyApproval: game.settings.get(MODULE_ID, "requireBuyApproval"),
        postTransactionCards: game.settings.get(MODULE_ID, "postTransactionCards")
      },
      premium: {
        ...premium,
        tierLabel: premium.tier === "champion"
          ? "Tools Champion"
          : premium.tier === "premium"
            ? "Tools Premium"
            : "Standard",
        validatedAtLabel: premium.validatedAt
          ? new Date(premium.validatedAt).toLocaleString()
          : null
      }
    };
  }

  static manageAccount(event) {
    event.preventDefault();
    EntitlementService.openAccount();
  }

  static async refreshAccess(event, target) {
    event.preventDefault();
    setDisabled(target,"Saving Marketplace settings.");

    try {
      await EntitlementService.refresh({ quiet: false });
      this.render({ force: true });
    } finally {
      setDisabled(target,"");
    }
  }

  static async save(event, target) {
    event.preventDefault();
    setDisabled(target,"Saving Marketplace settings.");

    try {
      const settingValues = {
        enablePriceVariance:Boolean(this.element.querySelector('[name=enablePriceVariance]')?.checked),
        buyRate: Number(this.element.querySelector("[name='buyRate']")?.value),
        sellRate: Number(this.element.querySelector("[name='sellRate']")?.value),
        enableSelling: Boolean(this.element.querySelector("[name='enableSelling']")?.checked),
        enableBuying: Boolean(this.element.querySelector("[name='enableBuying']")?.checked),
        enableLocations: Boolean(this.element.querySelector("[name='enableLocations']")?.checked),
        requireSellApproval: Boolean(this.element.querySelector("[name='requireSellApproval']")?.checked),
        requireBuyApproval: Boolean(this.element.querySelector("[name='requireBuyApproval']")?.checked),
        postTransactionCards: Boolean(this.element.querySelector("[name='postTransactionCards']")?.checked)
      };
      if (!Number.isFinite(settingValues.buyRate) || settingValues.buyRate < 1) {
        ui.notifications.error("Default Buy Rate must be 1 or higher.");
        return;
      }
      if (!Number.isFinite(settingValues.sellRate) || settingValues.sellRate < 0 || settingValues.sellRate > 1) {
        ui.notifications.error("Default Sell Rate must be between 0 and 1.");
        return;
      }
      if(settingValues.enablePriceVariance&&!game.settings.get(MODULE_ID,'pricingSeed'))await game.settings.set(MODULE_ID,'pricingSeed',foundry.utils.randomID(24));
      for (const [key, value] of Object.entries(settingValues)) {
        await game.settings.set(MODULE_ID, key, value);
      }

      CompendiumService.clearCache?.();

      for (const app of MorelordMarketplaceApp.instances) app.render();

      ui.notifications.info("Morelord Marketplace settings saved.");
      await this.close();
    } finally {
      setDisabled(target,"");
    }
  }

}
