import { Container } from "@/components/ui/Container";
import { getVehicleShowcaseData } from "@/lib/queries/vehicle-hotspots";
import { VEHICLE_VISUALS } from "@/lib/vehicle-visuals";
import { VehicleShowcaseHeading } from "./vehicle-showcase/VehicleShowcaseHeading";
import { VehicleShowcaseLazy } from "./vehicle-showcase/VehicleShowcaseLazy";
import { VehicleShowcaseShell } from "./vehicle-showcase/VehicleShowcaseShell";

const DEFAULT_VEHICLE_SLUG = "kran-manipulyator";

export async function VehicleShowcaseSection() {
  const entries = await getVehicleShowcaseData();
  if (entries.length === 0) return null;

  return (
    <section
      id="vehicle-showcase"
      className="vehicle-showcase-surface relative scroll-mt-16 overflow-hidden py-16 sm:py-20 lg:flex lg:min-h-[calc(100dvh-4rem+6rem)] lg:flex-col lg:py-6"
    >
      <Container className="relative z-10 lg:flex lg:flex-1 lg:flex-col">
        <VehicleShowcaseHeading title="Гидравлика на вашей технике" />

        <div className="mt-8 lg:mt-4 lg:flex lg:flex-1 lg:flex-col">
          {/* Интерактив (framer-motion, карусель, хотспоты) приезжает
              отдельным чанком только когда секция подошла к экрану. До этого —
              и навсегда, если чанк не загрузится — работает статическая
              витрина, отрисованная на сервере. */}
          <VehicleShowcaseLazy entries={entries} visuals={VEHICLE_VISUALS} defaultSlug={DEFAULT_VEHICLE_SLUG}>
            <VehicleShowcaseShell entries={entries} visuals={VEHICLE_VISUALS} defaultSlug={DEFAULT_VEHICLE_SLUG} />
          </VehicleShowcaseLazy>
        </div>
      </Container>
    </section>
  );
}
