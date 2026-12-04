import { integer, text, sqliteTable, primaryKey, index } from 'drizzle-orm/sqlite-core';

export const products = sqliteTable('products', {
  id: text('id').primaryKey(),
  position: integer('position').notNull(),
  category: text('category').notNull(),
  brand: text('brand').notNull(),
  name: text('name').notNull(),
  sku: text('sku').notNull().unique(),
  image: text('image').notNull(),
  price: integer('price').notNull(),
  tags: text('tags').notNull(),
  specs: text('specs').notNull()
});
export const carts = sqliteTable('carts', {
  owner: text('owner').primaryKey(),
  items: text('items').notNull().default('{}'),
  revision: integer('revision').notNull().default(0)
});
export const orders = sqliteTable('orders', {
  id: text('id').primaryKey(),
  owner: text('owner').notNull().references(() => carts.owner),
  createdAt: text('created_at').notNull()
}, t => [index('orders_owner_created').on(t.owner, t.createdAt)]);
export const lines = sqliteTable('order_lines', {
  orderId: text('order_id').notNull().references(() => orders.id),
  productId: text('product_id').notNull().references(() => products.id),
  name: text('name').notNull(),
  price: integer('price').notNull(),
  quantity: integer('quantity').notNull()
}, t => [primaryKey({columns: [t.orderId, t.productId]})]);
