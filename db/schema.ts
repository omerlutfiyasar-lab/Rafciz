import {index,uniqueIndex,integer,primaryKey,real,sqliteTable,text} from "drizzle-orm/sqlite-core";
export const products=sqliteTable("products",{
 id:text("id").primaryKey(),name:text("name").notNull(),width:integer("width").notNull(),height:integer("height").notNull(),depth:integer("depth").notNull(),price:integer("price").notNull(),image:text("image").notNull(),active:integer("active",{mode:"boolean"}).notNull().default(true),updatedAt:text("updated_at").notNull()
});
export const templateLikes=sqliteTable("template_likes",{
 id:text("id").primaryKey(),likes:integer("likes").notNull().default(0)
});
export const orders=sqliteTable("orders",{
 id:text("id").primaryKey(),productId:text("product_id").notNull(),productName:text("product_name").notNull(),customerName:text("customer_name").notNull(),phone:text("phone").notNull(),width:integer("width").notNull(),height:integer("height").notNull(),depth:integer("depth").notNull(),color:text("color").notNull(),quantity:integer("quantity").notNull().default(1),estimatedPrice:integer("estimated_price").notNull(),note:text("note").notNull().default(""),status:text("status").notNull().default("new"),legalAcceptedAt:text("legal_accepted_at").notNull().default(""),createdAt:text("created_at").notNull()
});
export const pricingSettings=sqliteTable("pricing_settings",{
 key:text("key").primaryKey(),value:integer("value").notNull().default(0),updatedAt:text("updated_at").notNull()
});
export const memberships=sqliteTable("memberships",{
 userId:text("user_id").primaryKey(),email:text("email").notNull(),displayName:text("display_name").notNull().default(""),bio:text("bio").notNull().default(""),role:text("role").notNull().default("customer"),plan:text("plan").notNull().default("free"),status:text("status").notNull().default("active"),verificationStatus:text("verification_status").notNull().default("not_submitted"),verifiedAt:text("verified_at"),city:text("city").notNull().default(""),specialties:text("specialties").notNull().default(""),trialEndsAt:text("trial_ends_at"),freeAccessUntil:text("free_access_until"),paidUntil:text("paid_until"),createdAt:text("created_at").notNull(),updatedAt:text("updated_at").notNull(),
 country:text("country").notNull().default(""),serviceRadiusKm:integer("service_radius_km").notNull().default(50),languages:text("languages").notNull().default("")
},t=>[index("idx_memberships_role_status").on(t.role,t.status),index("idx_memberships_location").on(t.country,t.city)]);
export const subscriptionRequests=sqliteTable("subscription_requests",{
 id:text("id").primaryKey(),userId:text("user_id").notNull(),email:text("email").notNull(),plan:text("plan").notNull(),amount:integer("amount").notNull(),currency:text("currency").notNull().default("TRY"),status:text("status").notNull().default("pending"),reviewNote:text("review_note").notNull().default(""),createdAt:text("created_at").notNull(),reviewedAt:text("reviewed_at"),reviewedBy:text("reviewed_by")
},t=>[index("idx_subscription_request_status").on(t.status,t.createdAt),index("idx_subscription_request_user").on(t.userId,t.createdAt)]);
export const proVerifications=sqliteTable("pro_verifications",{
 id:text("id").primaryKey(),userId:text("user_id").notNull(),email:text("email").notNull(),legalName:text("legal_name").notNull(),taxNumber:text("tax_number").notNull(),documentType:text("document_type").notNull(),documentKey:text("document_key").notNull(),status:text("status").notNull().default("pending"),reviewNote:text("review_note").notNull().default(""),legalAcceptedAt:text("legal_accepted_at").notNull().default(""),submittedAt:text("submitted_at").notNull(),reviewedAt:text("reviewed_at")
},t=>[uniqueIndex("idx_pro_verification_user").on(t.userId),index("idx_pro_verification_status").on(t.status,t.submittedAt)]);
export const requestLimits=sqliteTable("request_limits",{
 scope:text("scope").notNull(),actorKey:text("actor_key").notNull(),windowStart:integer("window_start").notNull(),requestCount:integer("request_count").notNull().default(1),updatedAt:text("updated_at").notNull()
},t=>[primaryKey({columns:[t.scope,t.actorKey]})]);
export const usageRights=sqliteTable("usage_rights",{
 userId:text("user_id").primaryKey(),measurementUses:integer("measurement_uses").notNull().default(0),measurementStartedAt:text("measurement_started_at"),updatedAt:text("updated_at").notNull()
});
export const marketplaceJobs=sqliteTable("marketplace_jobs",{
 id:text("id").primaryKey(),customerId:text("customer_id").notNull(),customerEmail:text("customer_email").notNull(),category:text("category").notNull().default("Diğer"),title:text("title").notNull(),country:text("country").notNull().default("Türkiye"),city:text("city").notNull(),district:text("district").notNull().default(""),preferredDate:text("preferred_date"),description:text("description").notNull(),budget:integer("budget").notNull().default(0),currency:text("currency").notNull().default("TRY"),status:text("status").notNull().default("open"),assignedProId:text("assigned_pro_id"),agreedPrice:integer("agreed_price").notNull().default(0),commissionRate:integer("commission_rate").notNull().default(0),commissionAmount:integer("commission_amount").notNull().default(0),createdAt:text("created_at").notNull()
},t=>[index("idx_marketplace_jobs_status_created").on(t.status,t.createdAt),index("idx_marketplace_jobs_location_category").on(t.country,t.city,t.category)]);
export const jobMedia=sqliteTable("job_media",{
 id:text("id").primaryKey(),jobId:text("job_id").notNull(),ownerId:text("owner_id").notNull(),kind:text("kind").notNull().default("photo"),objectKey:text("object_key").notNull(),contentType:text("content_type").notNull(),createdAt:text("created_at").notNull()
},t=>[index("idx_job_media_job").on(t.jobId)]);
export const notifications=sqliteTable("notifications",{
 id:text("id").primaryKey(),userId:text("user_id").notNull(),kind:text("kind").notNull(),title:text("title").notNull(),body:text("body").notNull().default(""),entityType:text("entity_type").notNull(),entityId:text("entity_id").notNull(),readAt:text("read_at"),createdAt:text("created_at").notNull()
},t=>[index("idx_notifications_user_created").on(t.userId,t.createdAt),index("idx_notifications_user_read").on(t.userId,t.readAt)]);
export const jobContracts=sqliteTable("job_contracts",{
 id:text("id").primaryKey(),jobId:text("job_id").notNull(),customerId:text("customer_id").notNull(),proId:text("pro_id").notNull(),termsSnapshot:text("terms_snapshot").notNull(),termsHash:text("terms_hash").notNull(),status:text("status").notNull().default("awaiting_signatures"),customerAcceptedAt:text("customer_accepted_at"),proAcceptedAt:text("pro_accepted_at"),createdAt:text("created_at").notNull(),updatedAt:text("updated_at").notNull()
},t=>[uniqueIndex("idx_job_contract_job").on(t.jobId),index("idx_job_contract_parties").on(t.customerId,t.proId)]);
export const jobMilestones=sqliteTable("job_milestones",{
 id:text("id").primaryKey(),jobId:text("job_id").notNull(),position:integer("position").notNull(),title:text("title").notNull(),amount:integer("amount").notNull(),status:text("status").notNull().default("pending"),createdAt:text("created_at").notNull(),updatedAt:text("updated_at").notNull()
},t=>[uniqueIndex("idx_job_milestone_position").on(t.jobId,t.position)]);
export const disputes=sqliteTable("disputes",{
 id:text("id").primaryKey(),jobId:text("job_id").notNull(),openedBy:text("opened_by").notNull(),reason:text("reason").notNull(),description:text("description").notNull(),status:text("status").notNull().default("open"),resolution:text("resolution").notNull().default(""),createdAt:text("created_at").notNull(),updatedAt:text("updated_at").notNull()
},t=>[index("idx_disputes_job_status").on(t.jobId,t.status)]);
export const auditLogs=sqliteTable("audit_logs",{
 id:text("id").primaryKey(),actorId:text("actor_id").notNull(),entityType:text("entity_type").notNull(),entityId:text("entity_id").notNull(),action:text("action").notNull(),details:text("details").notNull().default("{}"),createdAt:text("created_at").notNull()
},t=>[index("idx_audit_entity_created").on(t.entityType,t.entityId,t.createdAt)]);
export const jobOffers=sqliteTable("job_offers",{
 id:text("id").primaryKey(),jobId:text("job_id").notNull(),proId:text("pro_id").notNull(),proEmail:text("pro_email").notNull(),price:integer("price").notNull(),message:text("message").notNull().default(""),priceLines:text("price_lines").notNull().default("{}"),status:text("status").notNull().default("pending"),createdAt:text("created_at").notNull()
},t=>[index("idx_job_offers_job").on(t.jobId)]);
export const proReviews=sqliteTable("pro_reviews",{
 id:text("id").primaryKey(),jobId:text("job_id").notNull(),proId:text("pro_id").notNull(),customerId:text("customer_id").notNull(),rating:integer("rating").notNull(),comment:text("comment").notNull().default(""),createdAt:text("created_at").notNull()
},t=>[index("idx_pro_reviews_pro").on(t.proId),uniqueIndex("idx_review_job_once").on(t.jobId)]);
export const portfolioItems=sqliteTable("portfolio_items",{
 id:text("id").primaryKey(),proId:text("pro_id").notNull(),proName:text("pro_name").notNull(),title:text("title").notNull(),description:text("description").notNull().default(""),city:text("city").notNull().default(""),imageKey:text("image_key").notNull(),createdAt:text("created_at").notNull()
},t=>[index("idx_portfolio_pro_created").on(t.proId,t.createdAt)]);
export const communityPosts=sqliteTable("community_posts",{
 id:text("id").primaryKey(),authorId:text("author_id").notNull(),authorName:text("author_name").notNull(),authorRole:text("author_role").notNull().default("customer"),body:text("body").notNull(),createdAt:text("created_at").notNull()
},t=>[index("idx_community_created").on(t.createdAt)]);
export const communityComments=sqliteTable("community_comments",{
 id:text("id").primaryKey(),postId:text("post_id").notNull(),authorId:text("author_id").notNull(),authorName:text("author_name").notNull(),body:text("body").notNull(),createdAt:text("created_at").notNull()
},t=>[index("idx_comments_post").on(t.postId)]);
export const conversations=sqliteTable("conversations",{
 id:text("id").primaryKey(),customerId:text("customer_id").notNull(),customerName:text("customer_name").notNull(),proId:text("pro_id").notNull(),proName:text("pro_name").notNull(),jobId:text("job_id"),createdAt:text("created_at").notNull(),updatedAt:text("updated_at").notNull()
},t=>[index("idx_conversation_customer").on(t.customerId),index("idx_conversation_pro").on(t.proId)]);
export const directMessages=sqliteTable("direct_messages",{
 id:text("id").primaryKey(),conversationId:text("conversation_id").notNull(),senderId:text("sender_id").notNull(),body:text("body").notNull(),createdAt:text("created_at").notNull()
},t=>[index("idx_messages_conversation").on(t.conversationId,t.createdAt)]);
export const contentReports=sqliteTable("content_reports",{
 id:text("id").primaryKey(),reporterId:text("reporter_id").notNull(),targetType:text("target_type").notNull(),targetId:text("target_id").notNull(),reason:text("reason").notNull().default(""),status:text("status").notNull().default("open"),createdAt:text("created_at").notNull()
},t=>[index("idx_reports_status").on(t.status,t.createdAt)]);
export const customerProjects=sqliteTable("customer_projects",{
 id:text("id").primaryKey(),customerId:text("customer_id").notNull(),customerName:text("customer_name").notNull(),title:text("title").notNull(),description:text("description").notNull().default(""),city:text("city").notNull().default(""),width:integer("width").notNull().default(0),height:integer("height").notNull().default(0),depth:integer("depth").notNull().default(0),photoKey:text("photo_key").notNull(),designKey:text("design_key"),visibility:text("visibility").notNull().default("public"),invitedProId:text("invited_pro_id"),status:text("status").notNull().default("collecting"),legalAcceptedAt:text("legal_accepted_at").notNull().default(""),createdAt:text("created_at").notNull(),updatedAt:text("updated_at").notNull()
},t=>[index("idx_customer_projects_owner").on(t.customerId),index("idx_customer_projects_visibility").on(t.visibility,t.status)]);
export const projectQuotes=sqliteTable("project_quotes",{
 id:text("id").primaryKey(),projectId:text("project_id").notNull(),proId:text("pro_id").notNull(),proName:text("pro_name").notNull(),amount:integer("amount").notNull(),visibility:text("visibility").notNull().default("private"),note:text("note").notNull().default(""),status:text("status").notNull().default("pending"),createdAt:text("created_at").notNull()
},t=>[index("idx_project_quotes_project").on(t.projectId),index("idx_project_quotes_pro").on(t.proId)]);

export const communityLikes=sqliteTable("community_likes",{
 id:text("id").primaryKey(),postId:text("post_id").notNull(),userId:text("user_id").notNull(),createdAt:text("created_at").notNull()
},t=>[uniqueIndex("idx_community_like_user").on(t.postId,t.userId)]);
export const savedDesigns=sqliteTable("saved_designs",{
 id:text("id").primaryKey(),userId:text("user_id").notNull(),kind:text("kind").notNull(),name:text("name").notNull(),payload:text("payload").notNull(),photoKey:text("photo_key"),revision:integer("revision").notNull().default(1),createdAt:text("created_at").notNull(),updatedAt:text("updated_at").notNull()
},t=>[index("idx_saved_design_owner_updated").on(t.userId,t.updatedAt)]);
export const materialPriceObservations=sqliteTable("material_price_observations",{
 id:text("id").primaryKey(),materialKey:text("material_key").notNull(),sourceName:text("source_name").notNull(),sourceUrl:text("source_url").notNull(),pricePerM2:real("price_per_m2").notNull(),currency:text("currency").notNull().default("TRY"),includesVat:integer("includes_vat",{mode:"boolean"}).notNull().default(true),observedAt:text("observed_at").notNull(),createdAt:text("created_at").notNull()
},t=>[index("idx_material_price_observations_material_observed").on(t.materialKey,t.observedAt)]);
