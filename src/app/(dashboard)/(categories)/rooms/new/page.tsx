"use client";

import React, { useState, useMemo, useEffect, useRef } from "react";
import { useForm, useFieldArray } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  Loader2,
  X,
  Plus,
  Hotel,
  UploadCloud,
  Users,
  Sparkles,
  ArrowLeft,
  ChevronRight,
  ChevronLeft,
  Trash2,
  CheckCircle2,
  AlertCircle,
  Info,
  Star,
  BedDouble,
  Eye,
  Check,
} from "lucide-react";

import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Checkbox } from "@/components/ui/checkbox";
import { useAuthStore } from "@/stores/auth.store";
import { toast } from "sonner";

import { NewRoomProps, NewRoomSchema } from "./zod-schema";
import { amenityIconMap } from "@/components/icons";
import { addRooms } from "@/services/fetch.service";
import { useCurrentUser } from "@/services/queryes";
import { PageSkeleton } from "../_components/details.skeleton";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useRouter } from "next/navigation";
import { RoomImageArranger, RoomImageItem } from "../_components/room-image-arranger";
import { axiosApi } from "@/lib/axios";
import { AiDescriptionButton } from "@/components/ai-description-button";
import { Badge } from "@/components/ui/badge";
import { CompleteProfilePrompt } from "@/components/complete-profile-prompt";
import { useVendorProfileStatus } from "@/hooks/use-vendor-profile-status";
import { cn } from "@/lib/utils";

export const amenityKeys = Object.keys(amenityIconMap) as (keyof typeof amenityIconMap)[];

export type PendingRoomImage = {
  id: string;
  file?: File;
  url: string;
  public_id?: string;
  resource_type?: string;
};

const AddRoomForm = ({
  setEditMode,
}: {
  setEditMode?: React.Dispatch<
    React.SetStateAction<{ id: string; mode: boolean }>
  >;
}) => {
  const router = useRouter();
  const { data, isLoading } = useCurrentUser();
  const profileStatus = useVendorProfileStatus();
  const { uploadFile } = useAuthStore();

  const [hotelId, setHotelId] = useState<string>("");
  const [activeTab, setActiveTab] = useState<string>("basic");
  const [loading, setLoading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<{
    current: number;
    total: number;
    message: string;
  } | null>(null);

  // Local pending images with zero Cloudinary upload until submit
  const [pendingImages, setPendingImages] = useState<PendingRoomImage[]>([]);

  const [amenitySearch, setAmenitySearch] = useState("");
  const [propertyCustomAmenities, setPropertyCustomAmenities] = useState<string[]>([]);
  const [customAmenityInput, setCustomAmenityInput] = useState("");

  const form = useForm<NewRoomProps>({
    resolver: zodResolver(NewRoomSchema),
    defaultValues: {
      hotelId: "",
      name: "",
      description: "",
      basePrice: 1500,
      discountPrice: 0,
      capacity: { adults: 2, children: 0 },
      beds: [{ type: "double", quantity: 1 }],
      amenities: [],
      roomSizeSqm: 25,
      viewType: "city",
      images: [],
      totalRooms: 1,
      isActive: true,
    },
    mode: "onChange",
  });

  // Keep hotelId in sync
  useEffect(() => {
    const id = data?.data?.approvedData?.hotelId || data?.data?.serviceDetails?.id;
    if (id) {
      setHotelId(String(id));
      form.setValue("hotelId", String(id));
    }
  }, [data, form]);

  // Load custom amenities from property settings
  useEffect(() => {
    axiosApi
      .get("/vendors/property-settings")
      .then((res) => {
        if (res.data?.success && Array.isArray(res.data.data?.amenities)) {
          setPropertyCustomAmenities((prev) =>
            Array.from(new Set([...prev, ...res.data.data.amenities]))
          );
        }
      })
      .catch(() => {});
  }, []);

  // Cleanup object URLs on unmount
  useEffect(() => {
    return () => {
      pendingImages.forEach((img) => {
        if (img.url.startsWith("blob:")) {
          URL.revokeObjectURL(img.url);
        }
      });
    };
  }, [pendingImages]);

  const tabsContainerRef = useRef<HTMLDivElement>(null);

  // Auto-scroll active tab into view internally within the tabs container without shifting window or page
  useEffect(() => {
    if (!tabsContainerRef.current) return;
    const activeEl = tabsContainerRef.current.querySelector<HTMLElement>('[data-state="active"]');
    if (activeEl) {
      const container = tabsContainerRef.current;
      const targetScroll = activeEl.offsetLeft - (container.clientWidth - activeEl.clientWidth) / 2;
      container.scrollTo({
        left: Math.max(0, targetScroll),
        behavior: "smooth",
      });
    }
  }, [activeTab]);

  const selectedAmenities = form.watch("amenities") || [];

  const allAvailableAmenities = useMemo(() => {
    const set = new Set<string>([
      ...amenityKeys,
      ...propertyCustomAmenities,
    ]);
    return Array.from(set);
  }, [propertyCustomAmenities]);

  const handleAddCustomAmenity = () => {
    const trimmed = customAmenityInput.trim().toLowerCase().replace(/\s+/g, "_");
    if (!trimmed) return;
    if (!propertyCustomAmenities.includes(trimmed)) {
      setPropertyCustomAmenities((prev) => [...prev, trimmed]);
    }
    if (!selectedAmenities.includes(trimmed)) {
      form.setValue("amenities", [...selectedAmenities, trimmed], {
        shouldValidate: true,
        shouldDirty: true,
      });
    }
    setCustomAmenityInput("");
    toast.success(`Amenity "${trimmed.replace(/_/g, " ")}" added to room!`);
  };

  const { fields: bedFields, append: appendBed, remove: removeBed } =
    useFieldArray({ control: form.control, name: "beds" });

  // ── Local Image Selection (Zero Cloudinary upload here) ─────────
  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files?.length) return;
    const files = Array.from(e.target.files);

    const newItems: PendingRoomImage[] = files.map((file) => ({
      id: `local_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
      file,
      url: URL.createObjectURL(file),
      public_id: "",
      resource_type: "image",
    }));

    const updated = [...pendingImages, ...newItems];
    setPendingImages(updated);

    form.setValue(
      "images",
      updated.map((item) => ({
        url: item.url,
        public_id: item.public_id || "",
        resource_type: item.resource_type || "image",
      })),
      { shouldValidate: true, shouldDirty: true }
    );

    e.target.value = "";
    toast.success(`${newItems.length} photo(s) added as preview. Upload will occur on submit.`);
  };

  // ── Local Image Removal (Revokes Blob, Zero Cloudinary deletion) ─
  const removeImage = (index: number) => {
    const target = pendingImages[index];
    if (target?.url && target.url.startsWith("blob:")) {
      URL.revokeObjectURL(target.url);
    }
    const updated = pendingImages.filter((_, i) => i !== index);
    setPendingImages(updated);

    form.setValue(
      "images",
      updated.map((item) => ({
        url: item.url,
        public_id: item.public_id || "",
        resource_type: item.resource_type || "image",
      })),
      { shouldValidate: true, shouldDirty: true }
    );
  };

  // ── Local Image Reordering ──────────────────────────────────────
  const handleImagesReorder = (newImages: RoomImageItem[]) => {
    const updated: PendingRoomImage[] = newImages.map((item) => {
      const match = pendingImages.find((p) => p.url === item.url || p.id === (item as any).id);
      return (
        match || {
          id: `img_${Math.random()}`,
          url: item.url,
          public_id: item.public_id || "",
          resource_type: item.resource_type || "image",
        }
      );
    });

    setPendingImages(updated);
    form.setValue(
      "images",
      updated.map((item) => ({
        url: item.url,
        public_id: item.public_id || "",
        resource_type: item.resource_type || "image",
      })),
      { shouldValidate: true, shouldDirty: true }
    );
  };

  // ── Final Form Submission (Cloudinary upload executed here) ─────
  const onSubmit = async (values: NewRoomProps) => {
    if (pendingImages.length < 5) {
      toast.error(`Please add at least 5 photos (currently ${pendingImages.length} selected)`);
      setActiveTab("images");
      return;
    }

    setLoading(true);
    try {
      const finalImages: { url: string; public_id: string; resource_type: string }[] = [];
      const filesToUpload = pendingImages.filter((item) => item.file);
      const totalToUpload = filesToUpload.length;
      let uploadedCount = 0;

      for (let i = 0; i < pendingImages.length; i++) {
        const item = pendingImages[i];
        if (item.file) {
          uploadedCount++;
          setUploadProgress({
            current: uploadedCount,
            total: totalToUpload,
            message: `Uploading photo ${uploadedCount} of ${totalToUpload} to Cloudinary...`,
          });

          const res = await uploadFile(item.file);
          if (res?.success && res.url) {
            finalImages.push({
              url: res.url,
              public_id: res.public_id || "",
              resource_type: res.resource_type || "image",
            });
          } else {
            throw new Error(res?.message || `Failed to upload image: ${item.file.name}`);
          }
        } else if (item.url && !item.url.startsWith("blob:")) {
          finalImages.push({
            url: item.url,
            public_id: item.public_id || "",
            resource_type: item.resource_type || "image",
          });
        }
      }

      setUploadProgress({
        current: totalToUpload,
        total: totalToUpload,
        message: "Saving room details...",
      });

      const payload = {
        ...values,
        images: finalImages,
      };

      await addRooms(payload);
      toast.success("Room created successfully!");

      pendingImages.forEach((img) => {
        if (img.url.startsWith("blob:")) URL.revokeObjectURL(img.url);
      });
      setPendingImages([]);
      form.reset();

      if (setEditMode) {
        setEditMode((v) => ({ ...v, mode: false }));
      } else {
        router.push("/rooms");
      }
    } catch (err: any) {
      console.error("Room creation error:", err);
      toast.error(err?.response?.data?.message || err?.message || "Failed to create room");
    } finally {
      setLoading(false);
      setUploadProgress(null);
    }
  };

  if (profileStatus.isResolved && (profileStatus.hasNoProperty || !hotelId)) {
    return <CompleteProfilePrompt variant="page" />;
  }

  if (isLoading || !hotelId) {
    return <PageSkeleton />;
  }

  const basePrice = Number(form.watch("basePrice") || 0);
  const discountPrice = Number(form.watch("discountPrice") || 0);
  const savings = basePrice > 0 && discountPrice > 0 && discountPrice < basePrice ? basePrice - discountPrice : 0;
  const savingsPercent = basePrice > 0 && savings > 0 ? Math.round((savings / basePrice) * 100) : 0;

  return (
    <div className="w-full max-w-5xl mx-auto px-2 sm:px-4 py-4 space-y-6">
      {/* ── Top Header & Navigation ── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-border/50">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <button
              type="button"
              onClick={() => {
                if (setEditMode) {
                  setEditMode((v) => ({ ...v, mode: false }));
                } else {
                  router.push("/rooms");
                }
              }}
              className="hover:text-primary flex items-center gap-1 transition-colors cursor-pointer"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Rooms</span>
            </button>
            <span>/</span>
            <span className="text-foreground font-medium">New Room Type</span>
          </div>

          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-foreground flex items-center gap-2.5">
            <div className="h-8 w-8 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
              <Hotel className="h-4 w-4" />
            </div>
            <span>Add New Room Type</span>
          </h1>
          <p className="text-xs text-muted-foreground">
            Set up pricing, room size, guest capacity, amenities, and photo gallery.
          </p>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-center shrink-0">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => {
              if (setEditMode) {
                setEditMode((v) => ({ ...v, mode: false }));
              } else {
                router.push("/rooms");
              }
            }}
            className="rounded-lg sm:rounded-xl text-xs h-8 px-3 hover:bg-muted/50 transition-colors"
          >
            Cancel
          </Button>
          <Button
            type="button"
            size="sm"
            onClick={form.handleSubmit(onSubmit)}
            disabled={loading}
            className="rounded-lg sm:rounded-xl text-xs h-8 px-3.5 bg-primary text-primary-foreground font-semibold shadow-xs hover:bg-primary/90 transition-all shrink-0"
          >
            {loading ? (
              <>
                <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                <span>Saving...</span>
              </>
            ) : (
              <>
                <span className="sm:hidden">Create Room</span>
                <span className="hidden sm:inline">Save & Create Room</span>
              </>
            )}
          </Button>
        </div>
      </div>

      {/* ── Upload Progress Banner (When Submitting) ── */}
      {uploadProgress && (
        <div className="rounded-2xl border border-sky-500/30 bg-sky-500/10 p-4 shadow-sm animate-in fade-in duration-300">
          <div className="flex items-center gap-3">
            <Loader2 className="h-5 w-5 animate-spin text-sky-500 shrink-0" />
            <div className="flex-1 space-y-1">
              <p className="text-xs font-semibold text-foreground">{uploadProgress.message}</p>
              <div className="w-full bg-sky-500/20 h-1.5 rounded-full overflow-hidden">
                <div
                  className="bg-sky-500 h-full transition-all duration-300 rounded-full"
                  style={{
                    width: `${Math.round((uploadProgress.current / (uploadProgress.total || 1)) * 100)}%`,
                  }}
                />
              </div>
            </div>
            <span className="text-xs font-mono font-bold text-sky-500 shrink-0">
              {uploadProgress.current} / {uploadProgress.total}
            </span>
          </div>
        </div>
      )}

      {/* ── Main Form ── */}
      <Form {...form}>
        <form
          onSubmit={form.handleSubmit(onSubmit, (errors) => {
            console.error("Form validation errors:", errors);
            const errorKeys = Object.keys(errors);
            if (errorKeys.includes("name") || errorKeys.includes("basePrice") || errorKeys.includes("roomSizeSqm") || errorKeys.includes("description")) {
              setActiveTab("basic");
            } else if (errorKeys.includes("images")) {
              setActiveTab("images");
            } else if (errorKeys.includes("capacity") || errorKeys.includes("beds")) {
              setActiveTab("capacity");
            } else if (errorKeys.includes("amenities")) {
              setActiveTab("amenities");
            }
            toast.error("Please fill all required fields properly");
          })}
          className="space-y-6"
        >
          <Card className="w-full max-w-full rounded-2xl sm:rounded-3xl border border-border/60 bg-card/75 dark:bg-zinc-900/70 backdrop-blur-xl shadow-xs overflow-hidden">
            <CardContent className="p-3.5 sm:p-6 space-y-6">
              {/* ── Responsive Tabs List ── */}
              <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full max-w-full space-y-6">
                <div
                  ref={tabsContainerRef}
                  className="w-full max-w-full overflow-x-auto overflow-y-hidden scrollbar-hide no-scrollbar touch-pan-x -mx-0.5 px-0.5 sm:mx-0 sm:px-0"
                >
                  <TabsList
                    className="inline-flex sm:grid sm:grid-cols-4 w-auto min-w-full items-center !h-auto p-1 bg-muted/40 rounded-xl sm:rounded-2xl border border-border/50 gap-1"
                  >
                    <TabsTrigger
                      value="basic"
                      className="shrink-0 sm:shrink min-w-fit sm:min-w-0 rounded-lg sm:rounded-xl py-2 px-3 sm:px-4 text-xs font-semibold gap-1.5 whitespace-nowrap data-[state=active]:bg-card data-[state=active]:text-primary data-[state=active]:shadow-xs cursor-pointer transition-all"
                    >
                      <Hotel className="h-3.5 w-3.5 shrink-0" />
                      <span>Basic & Pricing</span>
                    </TabsTrigger>

                    <TabsTrigger
                      value="images"
                      className="shrink-0 sm:shrink min-w-fit sm:min-w-0 rounded-lg sm:rounded-xl py-2 px-3 sm:px-4 text-xs font-semibold gap-1.5 whitespace-nowrap data-[state=active]:bg-card data-[state=active]:text-primary data-[state=active]:shadow-xs cursor-pointer transition-all"
                    >
                      <UploadCloud className="h-3.5 w-3.5 shrink-0" />
                      <span>Room Photos</span>
                      <Badge
                        variant="outline"
                        className={cn(
                          "text-[10px] px-1.5 py-0 h-4 rounded-full font-bold ml-1",
                          pendingImages.length >= 5
                            ? "border-emerald-500/40 text-emerald-500 bg-emerald-500/10"
                            : "border-amber-500/40 text-amber-500 bg-amber-500/10"
                        )}
                      >
                        {pendingImages.length}/5
                      </Badge>
                    </TabsTrigger>

                    <TabsTrigger
                      value="capacity"
                      className="shrink-0 sm:shrink min-w-fit sm:min-w-0 rounded-lg sm:rounded-xl py-2 px-3 sm:px-4 text-xs font-semibold gap-1.5 whitespace-nowrap data-[state=active]:bg-card data-[state=active]:text-primary data-[state=active]:shadow-xs cursor-pointer transition-all"
                    >
                      <Users className="h-3.5 w-3.5 shrink-0" />
                      <span>Capacity & Beds</span>
                      <Badge variant="outline" className="text-[10px] px-1.5 py-0 h-4 rounded-full font-bold ml-1">
                        {bedFields.length} {bedFields.length === 1 ? "bed" : "beds"}
                      </Badge>
                    </TabsTrigger>

                    <TabsTrigger
                      value="amenities"
                      className="shrink-0 sm:shrink min-w-fit sm:min-w-0 rounded-lg sm:rounded-xl py-2 px-3 sm:px-4 text-xs font-semibold gap-1.5 whitespace-nowrap data-[state=active]:bg-card data-[state=active]:text-primary data-[state=active]:shadow-xs cursor-pointer transition-all"
                    >
                      <Sparkles className="h-3.5 w-3.5 shrink-0" />
                      <span>Amenities</span>
                      {selectedAmenities.length > 0 && (
                        <Badge variant="secondary" className="text-[10px] px-1.5 py-0 h-4 rounded-full font-bold ml-1 bg-primary/15 text-primary">
                          {selectedAmenities.length}
                        </Badge>
                      )}
                    </TabsTrigger>
                  </TabsList>
                </div>

                {/* ── 1. Basic & Pricing Tab ─────────────────────────── */}
                <TabsContent value="basic" className="space-y-6 pt-1 outline-none">
                  <div className="space-y-1">
                    <h3 className="text-base font-bold text-foreground">Room Details & Rate</h3>
                    <p className="text-xs text-muted-foreground">Specify the room name, size, view type, and night tariff.</p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    <FormField
                      control={form.control}
                      name="name"
                      render={({ field }) => (
                        <FormItem className="space-y-1.5">
                          <FormLabel className="text-xs font-semibold">Room Name / Type *</FormLabel>
                          <FormControl>
                            <Input {...field} placeholder="e.g. Deluxe Ocean View Suite" className="h-10 rounded-xl text-xs" />
                          </FormControl>
                          <FormMessage className="text-[11px]" />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="roomSizeSqm"
                      render={({ field }) => (
                        <FormItem className="space-y-1.5">
                          <FormLabel className="text-xs font-semibold">Room Size (sqm) *</FormLabel>
                          <FormControl>
                            <Input
                              type="number"
                              min={1}
                              {...field}
                              onChange={(e) => field.onChange(Number(e.target.value))}
                              className="h-10 rounded-xl text-xs"
                            />
                          </FormControl>
                          <FormMessage className="text-[11px]" />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="totalRooms"
                      render={({ field }) => (
                        <FormItem className="space-y-1.5">
                          <FormLabel className="text-xs font-semibold">Total Inventory Count *</FormLabel>
                          <FormControl>
                            <Input
                              type="number"
                              min={1}
                              {...field}
                              onChange={(e) => field.onChange(Number(e.target.value))}
                              className="h-10 rounded-xl text-xs"
                            />
                          </FormControl>
                          <FormMessage className="text-[11px]" />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="viewType"
                      render={({ field }) => (
                        <FormItem className="space-y-1.5">
                          <FormLabel className="text-xs font-semibold">Window View Type</FormLabel>
                          <Select onValueChange={field.onChange} defaultValue={field.value}>
                            <FormControl>
                              <SelectTrigger className="h-10 rounded-xl text-xs">
                                <SelectValue placeholder="Select view type" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent className="rounded-xl">
                              <SelectItem value="city">City View</SelectItem>
                              <SelectItem value="sea">Sea / Ocean View</SelectItem>
                              <SelectItem value="garden">Garden View</SelectItem>
                              <SelectItem value="mountain">Mountain View</SelectItem>
                              <SelectItem value="lake">Lake View</SelectItem>
                              <SelectItem value="none">No Specific View</SelectItem>
                            </SelectContent>
                          </Select>
                          <FormMessage className="text-[11px]" />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="basePrice"
                      render={({ field }) => (
                        <FormItem className="space-y-1.5">
                          <FormLabel className="text-xs font-semibold">Base Price per Night (₹) *</FormLabel>
                          <FormControl>
                            <Input
                              type="number"
                              min={1}
                              {...field}
                              onChange={(e) => field.onChange(Number(e.target.value))}
                              className="h-10 rounded-xl text-xs"
                            />
                          </FormControl>
                          <FormMessage className="text-[11px]" />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="discountPrice"
                      render={({ field }) => (
                        <FormItem className="space-y-1.5">
                          <div className="flex items-center justify-between">
                            <FormLabel className="text-xs font-semibold">Discounted Price (₹)</FormLabel>
                            {savings > 0 && (
                              <Badge variant="outline" className="text-[10px] px-1.5 py-0 border-emerald-500/30 text-emerald-500 bg-emerald-500/10">
                                {savingsPercent}% OFF
                              </Badge>
                            )}
                          </div>
                          <FormControl>
                            <Input
                              type="number"
                              min={0}
                              {...field}
                              onChange={(e) => field.onChange(Number(e.target.value))}
                              placeholder="0 if no discount"
                              className="h-10 rounded-xl text-xs"
                            />
                          </FormControl>
                          <FormMessage className="text-[11px]" />
                        </FormItem>
                      )}
                    />
                  </div>

                  <FormField
                    control={form.control}
                    name="description"
                    render={({ field }) => (
                      <FormItem className="space-y-1.5">
                        <div className="flex items-center justify-between pb-0.5">
                          <FormLabel className="text-xs font-semibold">Description & Atmosphere *</FormLabel>
                          <AiDescriptionButton
                            name={form.watch("name") || "Hotel Room"}
                            serviceType="hotel room"
                            amenities={selectedAmenities}
                            context={`Size: ${form.watch("roomSizeSqm")} sqm, View: ${form.watch("viewType")}, Capacity: ${form.watch("capacity.adults")} adults`}
                            currentDescription={field.value}
                            onGenerated={(aiText) =>
                              form.setValue("description", aiText, {
                                shouldValidate: true,
                                shouldDirty: true,
                              })
                            }
                          />
                        </div>
                        <FormControl>
                          <Textarea
                            {...field}
                            placeholder="Describe room comforts, furniture, interior aesthetics, and unique selling points..."
                            className="min-h-28 rounded-xl text-xs leading-relaxed"
                          />
                        </FormControl>
                        <FormMessage className="text-[11px]" />
                      </FormItem>
                    )}
                  />

                  <div className="flex justify-end pt-2">
                    <Button
                      type="button"
                      size="sm"
                      onClick={() => setActiveTab("images")}
                      className="rounded-lg sm:rounded-xl text-xs h-8 px-3.5 gap-1.5"
                    >
                      <span>Next</span>
                      <span className="hidden sm:inline">: Photos</span>
                      <ChevronRight className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </TabsContent>

                {/* ── 2. Room Photos Tab ────────────────────────────── */}
                <TabsContent value="images" className="space-y-4 pt-1 outline-none">
                  <div className="rounded-2xl border border-border/60 bg-muted/35 p-3.5 text-xs text-muted-foreground flex items-start gap-2.5">
                    <Info className="w-4 h-4 text-muted-foreground shrink-0 mt-0.5" />
                    <div className="space-y-0.5">
                      <p className="font-semibold text-foreground">Deferred Cloud Storage</p>
                      <p className="text-muted-foreground">
                        Selected images are previewed locally first. Cloudinary storage is only consumed when you click <strong>Save & Create Room</strong>. You can add, replace, reorder, or remove photos with zero wasted cloud storage.
                      </p>
                    </div>
                  </div>

                  <RoomImageArranger
                    images={pendingImages}
                    onChange={handleImagesReorder}
                    onUpload={handleImageChange}
                    onRemove={removeImage}
                    uploading={false}
                    errorMessage={form.formState.errors.images?.message}
                  />

                  <div className="flex items-center justify-between gap-2 pt-2">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => setActiveTab("basic")}
                      className="rounded-lg sm:rounded-xl text-xs h-8 px-3 gap-1.5 hover:bg-muted/50 shrink-0"
                    >
                      <ChevronLeft className="h-3.5 w-3.5" />
                      <span>Back</span>
                      <span className="hidden sm:inline">: Basic Info</span>
                    </Button>

                    <Button
                      type="button"
                      size="sm"
                      onClick={() => setActiveTab("capacity")}
                      className="rounded-lg sm:rounded-xl text-xs h-8 px-3.5 gap-1.5 shrink-0"
                    >
                      <span>Next</span>
                      <span className="hidden sm:inline">: Capacity & Beds</span>
                      <ChevronRight className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </TabsContent>

                {/* ── 3. Capacity & Beds Tab ────────────────────────── */}
                <TabsContent value="capacity" className="space-y-6 pt-1 outline-none">
                  <div className="space-y-1">
                    <h3 className="text-base font-bold text-foreground">Guest Capacity & Sleeping Layout</h3>
                    <p className="text-xs text-muted-foreground">Define maximum guest limits and individual bed arrangements.</p>
                  </div>

                  {/* Guests */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <FormField
                      control={form.control}
                      name="capacity.adults"
                      render={({ field }) => (
                        <FormItem className="space-y-1.5">
                          <FormLabel className="text-xs font-semibold">Max Adults *</FormLabel>
                          <FormControl>
                            <Input
                              type="number"
                              min={1}
                              {...field}
                              onChange={(e) => field.onChange(Number(e.target.value))}
                              className="h-10 rounded-xl text-xs"
                            />
                          </FormControl>
                          <FormMessage className="text-[11px]" />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="capacity.children"
                      render={({ field }) => (
                        <FormItem className="space-y-1.5">
                          <FormLabel className="text-xs font-semibold">Max Children</FormLabel>
                          <FormControl>
                            <Input
                              type="number"
                              min={0}
                              {...field}
                              onChange={(e) => field.onChange(Number(e.target.value))}
                              className="h-10 rounded-xl text-xs"
                            />
                          </FormControl>
                          <FormMessage className="text-[11px]" />
                        </FormItem>
                      )}
                    />
                  </div>

                  {/* Beds Section */}
                  <div className="space-y-3 pt-2">
                    <div className="flex items-center justify-between">
                      <div>
                        <Label className="text-xs font-bold text-foreground">Bed Configurations *</Label>
                        <p className="text-[11px] text-muted-foreground">Add all bed types available in this room.</p>
                      </div>

                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => appendBed({ type: "double", quantity: 1 })}
                        className="rounded-xl text-xs h-8 gap-1.5 border-primary/40 text-primary hover:bg-primary/10"
                      >
                        <Plus className="h-3 w-3" />
                        <span>Add Bed Type</span>
                      </Button>
                    </div>

                    <div className="space-y-3">
                      {bedFields.map((field, index) => (
                        <div
                          key={field.id}
                          className="flex flex-col sm:flex-row gap-3 sm:items-end p-3.5 rounded-2xl border border-border/50 bg-muted/20"
                        >
                          <FormField
                            control={form.control}
                            name={`beds.${index}.type`}
                            render={({ field }) => (
                              <FormItem className="flex-1 space-y-1.5">
                                <FormLabel className="text-xs font-semibold">Bed Type</FormLabel>
                                <Select onValueChange={field.onChange} defaultValue={field.value}>
                                  <FormControl>
                                    <SelectTrigger className="h-10 rounded-xl text-xs">
                                      <SelectValue placeholder="Select bed type" />
                                    </SelectTrigger>
                                  </FormControl>
                                  <SelectContent className="rounded-xl">
                                    <SelectItem value="single">Single Bed</SelectItem>
                                    <SelectItem value="double">Double Bed</SelectItem>
                                    <SelectItem value="queen">Queen Bed</SelectItem>
                                    <SelectItem value="king">King Bed</SelectItem>
                                    <SelectItem value="sofa">Sofa Bed</SelectItem>
                                  </SelectContent>
                                </Select>
                                <FormMessage className="text-[11px]" />
                              </FormItem>
                            )}
                          />

                          <FormField
                            control={form.control}
                            name={`beds.${index}.quantity`}
                            render={({ field }) => (
                              <FormItem className="w-full sm:w-32 space-y-1.5">
                                <FormLabel className="text-xs font-semibold">Quantity</FormLabel>
                                <FormControl>
                                  <Input
                                    type="number"
                                    min={1}
                                    {...field}
                                    onChange={(e) => field.onChange(Number(e.target.value))}
                                    className="h-10 rounded-xl text-xs"
                                  />
                                </FormControl>
                                <FormMessage className="text-[11px]" />
                              </FormItem>
                            )}
                          />

                          {bedFields.length > 1 && (
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              onClick={() => removeBed(index)}
                              className="h-10 w-10 text-rose-500 hover:text-rose-600 hover:bg-rose-500/10 rounded-xl shrink-0 self-end"
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-2">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => setActiveTab("images")}
                      className="rounded-lg sm:rounded-xl text-xs h-8 px-3 gap-1.5 hover:bg-muted/50 shrink-0"
                    >
                      <ChevronLeft className="h-3.5 w-3.5" />
                      <span>Back</span>
                      <span className="hidden sm:inline">: Photos</span>
                    </Button>

                    <Button
                      type="button"
                      size="sm"
                      onClick={() => setActiveTab("amenities")}
                      className="rounded-lg sm:rounded-xl text-xs h-8 px-3.5 gap-1.5 shrink-0"
                    >
                      <span>Next</span>
                      <span className="hidden sm:inline">: Amenities</span>
                      <ChevronRight className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </TabsContent>

                {/* ── 4. Amenities Tab ──────────────────────────────── */}
                <TabsContent value="amenities" className="space-y-4 pt-1 outline-none">
                  <div className="space-y-1">
                    <h3 className="text-base font-bold text-foreground">Room Amenities & Inclusions</h3>
                    <p className="text-xs text-muted-foreground">Select all amenities available inside this specific room type.</p>
                  </div>

                  {/* Search and Custom Amenity Adder */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
                    <Input
                      placeholder="Search amenities (e.g. wifi, ac, balcony)..."
                      value={amenitySearch}
                      onChange={(e) => setAmenitySearch(e.target.value)}
                      className="max-w-xs text-xs h-9 rounded-xl"
                    />

                    <div className="flex items-center gap-2 max-w-sm w-full">
                      <Input
                        placeholder="Add custom amenity..."
                        value={customAmenityInput}
                        onChange={(e) => setCustomAmenityInput(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") {
                            e.preventDefault();
                            handleAddCustomAmenity();
                          }
                        }}
                        className="text-xs h-9 rounded-xl"
                      />
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={handleAddCustomAmenity}
                        className="text-xs h-9 gap-1 border-primary/40 text-primary hover:bg-primary/10 rounded-xl shrink-0"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        <span>Add</span>
                      </Button>
                    </div>
                  </div>

                  {/* Amenities Single Controller Grid */}
                  <FormField
                    control={form.control}
                    name="amenities"
                    render={({ field }) => {
                      const currentSelected = field.value || [];

                      return (
                        <FormItem className="space-y-2">
                          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2.5 pt-2 max-h-80 overflow-y-auto pr-1">
                            {allAvailableAmenities
                              .filter((id) => id.toLowerCase().includes(amenitySearch.toLowerCase()))
                              .map((id) => {
                                const isCustom = !amenityKeys.includes(id as any);
                                const isChecked = currentSelected.includes(id);

                                return (
                                  <button
                                    type="button"
                                    key={id}
                                    onClick={() => {
                                      const next = isChecked
                                        ? currentSelected.filter((v: string) => v !== id)
                                        : [...currentSelected, id];
                                      field.onChange(next);
                                    }}
                                    className={cn(
                                      "flex items-center space-x-2.5 p-3 rounded-2xl border text-left transition-all cursor-pointer select-none",
                                      isChecked
                                        ? "border-primary bg-primary/10 dark:bg-primary/15 text-foreground shadow-xs"
                                        : "border-border/60 hover:bg-muted/40 text-muted-foreground"
                                    )}
                                  >
                                    <div
                                      className={cn(
                                        "size-4 shrink-0 rounded-[4px] border flex items-center justify-center transition-colors",
                                        isChecked
                                          ? "border-primary bg-primary text-primary-foreground"
                                          : "border-input bg-transparent"
                                      )}
                                    >
                                      {isChecked && <Check className="size-3.5 stroke-[2.5]" />}
                                    </div>
                                    <span className="font-medium capitalize truncate text-xs flex-1">
                                      {id.replace(/_/g, " ")}
                                    </span>
                                    {isCustom && (
                                      <Badge variant="secondary" className="text-[9px] px-1.5 py-0 h-4 uppercase font-bold text-primary">
                                        Custom
                                      </Badge>
                                    )}
                                  </button>
                                );
                              })}
                          </div>
                          <FormMessage className="text-[11px]" />
                        </FormItem>
                      );
                    }}
                  />

                  <div className="flex items-center justify-between gap-2 pt-4 border-t border-border/40">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => setActiveTab("capacity")}
                      className="rounded-lg sm:rounded-xl text-xs h-8 px-3 gap-1.5 hover:bg-muted/50 shrink-0"
                    >
                      <ChevronLeft className="h-3.5 w-3.5" />
                      <span>Back</span>
                      <span className="hidden sm:inline">: Capacity</span>
                    </Button>

                    <Button
                      type="submit"
                      disabled={loading}
                      className="rounded-lg sm:rounded-xl text-xs h-8 px-4 gap-1.5 bg-primary text-primary-foreground font-semibold shadow-xs hover:bg-primary/90 transition-all shrink-0"
                    >
                      {loading ? (
                        <>
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          <span>Creating...</span>
                        </>
                      ) : (
                        <>
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          <span>Create Room</span>
                        </>
                      )}
                    </Button>
                  </div>
                </TabsContent>
              </Tabs>
            </CardContent>
          </Card>
        </form>
      </Form>
    </div>
  );
};

export default AddRoomForm;
