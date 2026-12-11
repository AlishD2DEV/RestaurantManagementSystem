import { useAuth } from "@/auth/context/auth-context";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { AxiosError } from "axios";
import { Input } from "@/components/ui/input";
import { loginSchema } from "./schema/login-schema";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import ScreenLoader from "@/components/ui/screen-loader";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { useState } from "react";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/form";
import type { z } from "zod";
import BrandedLayout, { BrandedBanner } from "./branded-layout";
import { toast } from "sonner";
import { useTheme } from "@/providers/theme-provider";
import { Sun, Moon } from "lucide-react";

type T_LoginSchema = z.infer<typeof loginSchema>;

export function LogIn() {
  const [isLoading, setIsLoading] = useState(false);
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { login } = useAuth();
  const { theme, toggleTheme } = useTheme();

  const form = useForm<T_LoginSchema>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "" },
  });

  async function onSubmit(values: T_LoginSchema) {
    try {
      setIsLoading(true);
      await login(values.email, values.password);
      const raw = searchParams.get("next") || "/dashboard";
      const nextPath =
        raw.startsWith("/") && !raw.startsWith("//") ? raw : "/dashboard";
      navigate(nextPath, { replace: true });
    } catch (error) {
      const message =
        error instanceof AxiosError
          ? (error.response?.data?.message ?? "Login failed")
          : "Login failed";
      toast.error(message);
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <div className="w-full h-screen flex justify-center items-center gap-16 p-4 overflow-y-auto relative bg-background">
      {/* Theme Toggle - top right */}
      <Button
        variant="ghost"
        size="icon"
        className="fixed top-4 right-4 z-50 h-9 w-9 rounded-full border bg-background"
        onClick={toggleTheme}
      >
        {theme === "dark" ? (
          <Sun className="h-5 w-5" />
        ) : (
          <Moon className="h-5 w-5" />
        )}
      </Button>

      <BrandedLayout />
      <div className="w-full max-w-md flex flex-col gap-4">
        <BrandedBanner />
        <Card className="w-full max-w-md h-85">
          {isLoading && <ScreenLoader />}
          <CardHeader>
            <CardTitle>Login to your account</CardTitle>
            <CardDescription>
              Enter your email below to login to your account
            </CardDescription>
          </CardHeader>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)}>
              <CardContent className="space-y-4">
                <FormField
                  control={form.control}
                  name="email"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Email Address</FormLabel>
                      <FormControl>
                        <Input
                          placeholder="johndoe@gmail.com"
                          type="email"
                          autoComplete="email"
                          autoFocus
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="password"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Password</FormLabel>
                      <FormControl>
                        <Input
                          placeholder="*******"
                          type="password"
                          autoComplete="current-password"
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </CardContent>
              <div className="grid grid-cols-1 place-items-center gap-2 mt-3">
                <Button type="submit" className="w-[93%]">
                  Login
                </Button>
                <Link to="/register" className="w-[93%]">
                  <Button type="button" variant="outline" className="w-full">
                    Register
                  </Button>
                </Link>
              </div>
            </form>
          </Form>
        </Card>
      </div>
    </div>
  );
}
