export const PERMISSIONS = [
  // Dashboard
  {
    name: "dashboard.view",
    module: "dashboard",
    action: "view",
    description: "View dashboard statistics",
  },

  // Users
  {
    name: "users.view",
    module: "users",
    action: "view",
    description: "View users",
  },
  {
    name: "users.create",
    module: "users",
    action: "create",
    description: "Create users",
  },
  {
    name: "users.update",
    module: "users",
    action: "update",
    description: "Update users",
  },
  {
    name: "users.delete",
    module: "users",
    action: "delete",
    description: "Delete users",
  },
  {
    name: "users.block",
    module: "users",
    action: "block",
    description: "Block and unblock users",
  },

  // Roles and Permissions
  {
    name: "roles.view",
    module: "roles",
    action: "view",
    description: "View roles",
  },
  {
    name: "roles.manage",
    module: "roles",
    action: "manage",
    description: "Create and manage roles",
  },
  {
    name: "permissions.view",
    module: "permissions",
    action: "view",
    description: "View permissions",
  },
  {
    name: "permissions.manage",
    module: "permissions",
    action: "manage",
    description: "Manage permissions",
  },

  // Products
  {
    name: "products.view",
    module: "products",
    action: "view",
    description: "View products",
  },
  {
    name: "products.create",
    module: "products",
    action: "create",
    description: "Create products",
  },
  {
    name: "products.update",
    module: "products",
    action: "update",
    description: "Update products",
  },
  {
    name: "products.delete",
    module: "products",
    action: "delete",
    description: "Delete products",
  },

  // Categories
  {
    name: "categories.view",
    module: "categories",
    action: "view",
    description: "View categories",
  },
  {
    name: "categories.manage",
    module: "categories",
    action: "manage",
    description: "Manage categories",
  },

  // Brands
  {
    name: "brands.view",
    module: "brands",
    action: "view",
    description: "View brands",
  },
  {
    name: "brands.manage",
    module: "brands",
    action: "manage",
    description: "Manage brands",
  },

  // Inventory
  {
    name: "inventory.view",
    module: "inventory",
    action: "view",
    description: "View inventory",
  },
  {
    name: "inventory.manage",
    module: "inventory",
    action: "manage",
    description: "Manage inventory",
  },
  {
    name: "inventory.adjust",
    module: "inventory",
    action: "adjust",
    description: "Adjust stock quantities",
  },
  {
    name: "inventory.transfer",
    module: "inventory",
    action: "transfer",
    description: "Transfer stock between warehouses",
  },

  // Warehouses
  {
    name: "warehouses.view",
    module: "warehouses",
    action: "view",
    description: "View warehouses",
  },
  {
    name: "warehouses.manage",
    module: "warehouses",
    action: "manage",
    description: "Manage warehouses",
  },

  // Suppliers
  {
    name: "suppliers.view",
    module: "suppliers",
    action: "view",
    description: "View suppliers",
  },
  {
    name: "suppliers.manage",
    module: "suppliers",
    action: "manage",
    description: "Manage suppliers",
  },

  // Customers
  {
    name: "customers.view",
    module: "customers",
    action: "view",
    description: "View customers",
  },
  {
    name: "customers.manage",
    module: "customers",
    action: "manage",
    description: "Manage customers",
  },

  // Orders
  {
    name: "orders.view",
    module: "orders",
    action: "view",
    description: "View orders",
  },
  {
    name: "orders.create",
    module: "orders",
    action: "create",
    description: "Create orders",
  },
  {
    name: "orders.update",
    module: "orders",
    action: "update",
    description: "Update orders",
  },
  {
    name: "orders.cancel",
    module: "orders",
    action: "cancel",
    description: "Cancel orders",
  },

  // Sales and POS
  {
    name: "sales.view",
    module: "sales",
    action: "view",
    description: "View sales",
  },
  {
    name: "sales.create",
    module: "sales",
    action: "create",
    description: "Create sales",
  },
  {
    name: "sales.refund",
    module: "sales",
    action: "refund",
    description: "Process sales refunds",
  },

  // Invoices
  {
    name: "invoices.view",
    module: "invoices",
    action: "view",
    description: "View invoices",
  },
  {
    name: "invoices.manage",
    module: "invoices",
    action: "manage",
    description: "Manage invoices",
  },

  // Payments
  {
    name: "payments.view",
    module: "payments",
    action: "view",
    description: "View payments",
  },
  {
    name: "payments.manage",
    module: "payments",
    action: "manage",
    description: "Manage payments",
  },

  // Expenses
  {
    name: "expenses.view",
    module: "expenses",
    action: "view",
    description: "View expenses",
  },
  {
    name: "expenses.manage",
    module: "expenses",
    action: "manage",
    description: "Manage expenses",
  },

  // Reports
  {
    name: "reports.view",
    module: "reports",
    action: "view",
    description: "View reports",
  },
  {
    name: "reports.export",
    module: "reports",
    action: "export",
    description: "Export reports",
  },

  // Notifications
  {
    name: "notifications.view",
    module: "notifications",
    action: "view",
    description: "View notifications",
  },
  {
    name: "notifications.manage",
    module: "notifications",
    action: "manage",
    description: "Manage notifications",
  },

  // Complaints
  {
    name: "complaints.view",
    module: "complaints",
    action: "view",
    description: "View complaints",
  },
  {
    name: "complaints.reply",
    module: "complaints",
    action: "reply",
    description: "Reply to customer complaints",
  },
  {
    name: "complaints.manage",
    module: "complaints",
    action: "manage",
    description: "Manage complaints",
  },

  // Activity Logs
  {
    name: "activity_logs.view",
    module: "activity_logs",
    action: "view",
    description: "View system activity logs",
  },

  // Settings
  {
    name: "settings.view",
    module: "settings",
    action: "view",
    description: "View system settings",
  },
  {
    name: "settings.manage",
    module: "settings",
    action: "manage",
    description: "Manage system settings",
  },

  // Customer storefront permissions
  {
    name: "storefront.view",
    module: "storefront",
    action: "view",
    description: "Browse the online store",
  },
  {
    name: "profile.view",
    module: "profile",
    action: "view",
    description: "View own profile",
  },
  {
    name: "profile.update",
    module: "profile",
    action: "update",
    description: "Update own profile",
  },
  {
    name: "my_orders.view",
    module: "my_orders",
    action: "view",
    description: "View own orders",
  },
  {
    name: "my_complaints.create",
    module: "my_complaints",
    action: "create",
    description: "Submit customer complaints",
  },
];