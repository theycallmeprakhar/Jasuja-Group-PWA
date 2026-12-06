# Jasuja Group — Phase 1 Frontend Architecture Handoff

## 1. Organization & Role Scope
- **Parent Organization**: **Jasuja Group** (`src/config/brand.ts`, `src/mock/data.ts`)
- **Approved Roles (Phase 1)**:
  1. `builder` — **Builder — Super Admin**: Full organization visibility, master registration of properties, independent land assets, floors, flats, shops, property manager management & assignments, and organization-wide services/income.
  2. `manager` — **Property Manager — Admin**: Strictly scoped via frontend route guards and centralized data filtering to assigned properties only, with a multi-property selector (including "All Assigned Properties") and access to the 8 property services for assigned properties.
- **Zero Backend / Zero Database**: All state resides in centralized React state (`src/state/JasujaStore.tsx`) initialized from `src/mock/data.ts`, modularly separated for future API replacement.

## 2. Entity Hierarchy (`src/mock/types.ts` & `src/state/JasujaStore.tsx`)
- `Organization` -> `Jasuja Group`
- `PropertyRecord` -> `FloorRecord` -> `SubPropertyRecord` (`flat` | `shop`)
- `LandAssetRecord` (independent undeveloped land OR optional bidirectional link to a `PropertyRecord`)
- `ParkingSlotRecord` (linked to `PropertyRecord` and optionally allocated to a `SubPropertyRecord`)
- `PropertyManagerRecord` & `ManagerPropertyAssignment` (1-to-many assignment table)
- `PropertyServicesDataset` (8 approved modules: Rent Agreement, Income [Rental vs Sale], Cleaning, Security, Parking, Property Tax, Visitor Parking, Electricity)

## 3. UI Modules & 3D Compatibility
- `BuilderDashboard` & `ManagerDashboard`
- `PropertiesPage`, `PropertyDetailPage` (includes live `BuildingExplorer3D` derived from centralized floors & sub-properties), `FloorDetailPage`
- `LandRegistrationPage`, `SubPropertyRegistrationPage` (shared Flat & Shop registration + validation), `PropertyManagersPage`
- `ServicesModulePage` (all 8 service modules with property and sub-property context)
- `LandingView` (`Landing3DScene`) & `LoginView` (`Login3DScene`)
