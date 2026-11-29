const permissions = (...names) => names;

export const ROLES = [
  {
    name: "super_admin",
    displayName: "Super Administrator",
    description: "Full system access",
    permissions: "*",
    isSystem: true,
  },

  {
    name: "admin",
    displayName: "Administrator",
    description: "Store administration",
    permissions: permissions(
      "dashboard.view",

      "users.view",
      "users.create",
      "users.update",
      "users.block",

      "roles.view",
      "permissions.view",

      "products.view",
      "products.create",
      "products.update",
      "products.delete",

      "categories.view",
      "categories.manage",

      "brands.view",
      "brands.manage",

      "inventory.view",
      "inventory.manage",
      "inventory.adjust",
      "inventory.transfer",

      "warehouses.view",
      "warehouses.manage",

      "suppliers.view",
      "suppliers.manage",

      "customers.view",
      "customers.manage",

      "orders.view",
      "orders.create",
      "orders.update",
      "orders.cancel",

      "sales.view",
      "sales.create",
      "sales.refund",

      "invoices.view",
      "invoices.manage",

      "payments.view",
      "payments.manage",

      "expenses.view",
      "expenses.manage",

      "reports.view",
      "reports.export",

      "notifications.view",
      "notifications.manage",

      "complaints.view",
      "complaints.reply",
      "complaints.manage",

      "activity_logs.view",

      "settings.view"
    ),
    isSystem: true,
  },

  {
    name: "sales_manager",
    displayName: "Sales Manager",
    description: "Manage sales and customer operations",
    permissions: permissions(
      "dashboard.view",
      "products.view",
      "categories.view",
      "brands.view",
      "inventory.view",
      "customers.view",
      "customers.manage",
      "orders.view",
      "orders.create",
      "orders.update",
      "orders.cancel",
      "sales.view",
      "sales.create",
      "sales.refund",
      "invoices.view",
      "invoices.manage",
      "payments.view",
      "payments.manage",
      "reports.view",
      "reports.export",
      "complaints.view",
      "complaints.reply",
      "notifications.view"
    ),
    isSystem: true,
  },

  {
    name: "inventory_manager",
    displayName: "Inventory Manager",
    description: "Manage products and inventory",
    permissions: permissions(
      "dashboard.view",
      "products.view",
      "products.create",
      "products.update",
      "categories.view",
      "categories.manage",
      "brands.view",
      "brands.manage",
      "inventory.view",
      "inventory.manage",
      "inventory.adjust",
      "inventory.transfer",
      "warehouses.view",
      "warehouses.manage",
      "suppliers.view",
      "suppliers.manage",
      "reports.view"
    ),
    isSystem: true,
  },

  {
    name: "cashier",
    displayName: "Cashier",
    description: "Operate the point of sale system",
    permissions: permissions(
      "products.view",
      "inventory.view",
      "customers.view",
      "customers.manage",
      "sales.view",
      "sales.create",
      "invoices.view",
      "payments.view"
    ),
    isSystem: true,
  },

  {
    name: "support",
    displayName: "Customer Support",
    description: "Handle customer inquiries and complaints",
    permissions: permissions(
      "customers.view",
      "orders.view",
      "complaints.view",
      "complaints.reply",
      "notifications.view"
    ),
    isSystem: true,
  },

  {
    name: "customer",
    displayName: "Customer",
    description: "Online store customer",
    permissions: permissions(
      "storefront.view",
      "profile.view",
      "profile.update",
      "my_orders.view",
      "my_complaints.create"
    ),
    isSystem: true,
  },
];