SET LOCAL lock_timeout = '5s';

CREATE TABLE "public"."product_detail_visibility" (
    "product_id" "uuid" NOT NULL,
    "show_availability" boolean DEFAULT true NOT NULL,
    "show_article" boolean DEFAULT true NOT NULL,
    "show_brands" boolean DEFAULT true NOT NULL,
    CONSTRAINT "product_detail_visibility_pkey" PRIMARY KEY ("product_id"),
    CONSTRAINT "product_detail_visibility_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "public"."products"("id") ON DELETE CASCADE
);

ALTER TABLE "public"."product_detail_visibility" ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public can read visibility of published products"
    ON "public"."product_detail_visibility" FOR SELECT TO "anon", "authenticated"
    USING (EXISTS (
        SELECT 1 FROM "public"."products"
        WHERE "products"."id" = "product_detail_visibility"."product_id"
          AND "products"."published" = true
    ));

REVOKE ALL ON TABLE "public"."product_detail_visibility" FROM PUBLIC, "anon", "authenticated";
GRANT SELECT ON TABLE "public"."product_detail_visibility" TO "anon", "authenticated";
GRANT ALL ON TABLE "public"."product_detail_visibility" TO "service_role";

-- Publish visibility through the same revision and sealed snapshot as the rest of the catalog.
CREATE TRIGGER product_detail_visibility_content_revision
    AFTER INSERT OR UPDATE OR DELETE ON "public"."product_detail_visibility"
    FOR EACH STATEMENT EXECUTE FUNCTION "public"."bump_content_revision"();

CREATE FUNCTION "catalog_private"."capture_product_detail_fields"()
    RETURNS trigger
    LANGUAGE plpgsql
    SET search_path = ''
AS $function$
BEGIN
    NEW.payload := NEW.payload || coalesce((
    SELECT jsonb_build_object(
        'availability', product.availability,
        'product_detail_visibility', CASE WHEN visibility.product_id IS NOT NULL THEN jsonb_build_object(
            'show_availability', visibility.show_availability,
            'show_article', visibility.show_article,
            'show_brands', visibility.show_brands
        ) END
    )
    FROM public.products AS product
    LEFT JOIN public.product_detail_visibility AS visibility ON visibility.product_id = product.id
    WHERE product.slug = NEW.key
    ), '{}'::jsonb);

    RETURN NEW;
END;
$function$;

REVOKE ALL ON FUNCTION "catalog_private"."capture_product_detail_fields"() FROM PUBLIC, "anon", "authenticated";
GRANT EXECUTE ON FUNCTION "catalog_private"."capture_product_detail_fields"() TO "service_role";

CREATE TRIGGER capture_product_detail_fields
    BEFORE INSERT ON "catalog_private"."catalog_release_documents"
    FOR EACH ROW WHEN (NEW.kind = 'product')
    EXECUTE FUNCTION "catalog_private"."capture_product_detail_fields"();
