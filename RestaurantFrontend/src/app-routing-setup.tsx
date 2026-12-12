import { Navigate, Route, Routes } from "react-router-dom";
import { LogIn } from "./pages/auth/login";
import { RequireAuth } from "./providers/require-auth";
import { RequireAdmin } from "./providers/require-admin";
import { DashboardPage } from "./pages/dashboard/dashboard-page";
import LayoutPage from "./providers/sidebar-layout";
import Register from "./pages/auth/register";
import Categories from "./pages/categories";
import CreateCategory from "./pages/categories/create";
import UpdateCategory from "./pages/categories/edit";
import CreateProduct from "./pages/product/create";
import EditProduct from "./pages/product/edit";
import CategoryList from "./pages/billing/billing";
import BillingPage from "./pages/billing/billing";
import Bills from "./pages/billing";
import ErrorPage from "./components/common/error-404";
import RequireGuest from "./providers/require-guest";
import Products from "./pages/product";
import CreateBatch from "./pages/batches/create";
import EditBatch from "./pages/batches/edit";
import Batches from "./pages/batches";
import Offers from "./pages/offers";
import CreateOffer from "./pages/offers/create";
import EditOffer from "./pages/offers/edit";
import Help from "./pages/help";
import Tables from "./pages/tables";
import Orders from "./pages/orders";
import TableOrder from "./pages/orders/table-order";
import Staff from "./pages/staff";

const AppRoutingSetup = () => {
  return (
    <Routes>
      <Route path="/" element={<Navigate to="/login" replace />} />
      <Route element={<RequireGuest />}>
        <Route path="/login" element={<LogIn />} />
        <Route path="/register" element={<Register />} />
      </Route>

      <Route element={<RequireAuth />}>
        <Route element={<LayoutPage />}>
          <Route element={<RequireAdmin />}>
            <Route path="/dashboard" element={<DashboardPage />} />
          </Route>
          <Route path="/category" element={<Categories />} />
          <Route path="/category/create" element={<CreateCategory />} />
          <Route path="/category/:id" element={<UpdateCategory />} />
          <Route path="/product" element={<Products />} />
          <Route path="/product/create" element={<CreateProduct />} />
          <Route path="/product/:id" element={<EditProduct />} />
          <Route path="/batch" element={<Batches />} />
          <Route path="/batch/create" element={<CreateBatch />} />
          <Route path="/batch/:id" element={<EditBatch />} />
          <Route path="/offer" element={<Offers />} />
          <Route path="/offer/create" element={<CreateOffer />} />
          <Route path="/offer/:id" element={<EditOffer />} />
          <Route path="/billing" element={<BillingPage />} />
          <Route path="/bill" element={<Bills />} />
          <Route path="/help" element={<Help />} />

          {/* Restaurant floor */}
          <Route path="/tables" element={<Tables />} />
          <Route path="/orders" element={<Orders />} />
          <Route path="/order/:tableId" element={<TableOrder />} />
          <Route path="/staff" element={<Staff />} />

          <Route path="/options" element={<CategoryList />} />
        </Route>
        <Route path="*" element={<ErrorPage />} />
      </Route>
      <Route path="*" element={<ErrorPage />} />
    </Routes>
  );
};

export default AppRoutingSetup;
