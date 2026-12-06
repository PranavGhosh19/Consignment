
"use client";

import { useState, useEffect, useMemo, useCallback } from "react";
import { useRouter } from 'next/navigation';
import { onAuthStateChanged, User } from 'firebase/auth';
import { collection, query, DocumentData, orderBy, doc, getDoc, getDocs } from 'firebase/firestore';
import { auth, db } from '@/lib/firebase';
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useToast } from "@/hooks/use-toast";
import { Skeleton } from "@/components/ui/skeleton";
import { format, isSameDay, isToday, isTomorrow } from "date-fns";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { Input } from "@/components/ui/input";
import { Calendar as CalendarIcon, Search, X, Filter, RadioTower, Sunrise, Award } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import Link from "next/link";

const StatCard = ({ title, value, icon: Icon, href }: { title: string, value: number, icon: React.ElementType, href: string }) => (
    <Link href={href}>
        <Card className="cursor-pointer hover:bg-secondary">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">{title}</CardTitle>
                <Icon className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
                <div className="text-2xl font-bold">{value}</div>
            </CardContent>
        </Card>
    </Link>
);

export default function ManageShipmentsPage() {
  const [user, setUser] = useState<User | null>(null);
  const [shipments, setShipments] = useState<DocumentData[]>([]);
  const [loading, setLoading] = useState(true);
  
  // Filter states
  const [showFilters, setShowFilters] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [dateFilter, setDateFilter] = useState<Date | undefined>();
  const [goLiveDateFilter, setGoLiveDateFilter] = useState<Date | undefined>();

  const router = useRouter();
  const { toast } = useToast();

  useEffect(() => {
    const unsubscribeAuth = onAuthStateChanged(auth, async (currentUser) => {
      if (currentUser) {
        const userDocRef = doc(db, 'users', currentUser.uid);
        const userDoc = await getDoc(userDocRef);
        if (userDoc.exists() && userDoc.data()?.userType === 'employee') {
           setUser(currentUser);
        } else {
            router.push('/dashboard');
        }
      } else {
        router.push('/login');
      }
    });
    return () => unsubscribeAuth();
  }, [router]);
  
  const fetchShipments = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    try {
        const shipmentsCollectionRef = collection(db, 'shipments');
        const q = query(shipmentsCollectionRef, orderBy('createdAt', 'desc'));
        const querySnapshot = await getDocs(q);
        const shipmentsList = querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        setShipments(shipmentsList);
    } catch (error) {
        console.error("Error fetching shipments: ", error);
        toast({ title: "Error", description: "Could not fetch shipments.", variant: "destructive" });
    } finally {
        setLoading(false);
    }
  }, [toast, user]);

  useEffect(() => {
    if (user) {
        fetchShipments();
    }
  }, [user, fetchShipments]);
  
  const filteredShipments = useMemo(() => {
    return shipments.filter(shipment => {
        const searchTermMatch = searchTerm 
            ? (shipment.productName && shipment.productName.toLowerCase().includes(searchTerm.toLowerCase())) ||
              (shipment.exporterName && shipment.exporterName.toLowerCase().includes(searchTerm.toLowerCase()))
            : true;

        const statusMatch = statusFilter !== 'all' ? shipment.status === statusFilter : true;
        
        const dateMatch = dateFilter 
            ? (shipment.createdAt && isSameDay(shipment.createdAt.toDate(), dateFilter))
            : true;
        
        const goLiveDateMatch = goLiveDateFilter
            ? (shipment.goLiveAt && isSameDay(shipment.goLiveAt.toDate(), goLiveDateFilter))
            : true;

        return searchTermMatch && statusMatch && dateMatch && goLiveDateMatch;
    });
  }, [shipments, searchTerm, statusFilter, dateFilter, goLiveDateFilter]);

  const stats = useMemo(() => {
    const liveToday = shipments.filter(s => s.goLiveAt && isToday(s.goLiveAt.toDate()) && s.status !== 'awarded').length;
    const liveTomorrow = shipments.filter(s => s.goLiveAt && isTomorrow(s.goLiveAt.toDate())).length;
    const awarded = shipments.filter(s => s.status === 'awarded').length;
    return { liveToday, liveTomorrow, awarded };
  }, [shipments]);


  const getStatusVariant = (status: string) => {
    switch (status) {
      case 'live':
        return 'success';
      case 'awarded':
        return 'success';
      case 'draft':
      case 'scheduled':
        return 'secondary';
      default:
        return 'outline';
    }
  };

  const handleRowClick = (publicId: string) => {
    router.push(`/dashboard/shipment/${publicId}`);
  };

  const clearFilters = () => {
    setSearchTerm("");
    setStatusFilter("all");
    setDateFilter(undefined);
    setGoLiveDateFilter(undefined);
  }

  if (loading) {
    return (
        <div className="container py-6 md:py-10">
            <div className="flex justify-between items-center mb-8">
                <Skeleton className="h-10 w-64" />
            </div>
            <Skeleton className="h-96 w-full" />
        </div>
    )
  }

  return (
    <div className="container py-6 md:py-10">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-8 gap-4">
        <h1 className="text-2xl sm:text-3xl font-bold font-headline">Manage All Shipments</h1>
        <Button variant="outline" onClick={() => setShowFilters(!showFilters)}>
          <Filter className="mr-2 h-4 w-4" />
          {showFilters ? 'Hide Filters' : 'Apply Filter'}
        </Button>
      </div>

       <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3 mb-8">
            <StatCard title="Live for Today" value={stats.liveToday} icon={RadioTower} href="/dashboard/shipments/live-today" />
            <StatCard title="Live Tomorrow" value={stats.liveTomorrow} icon={Sunrise} href="/dashboard/shipments/live-tomorrow" />
            <StatCard title="Awarded" value={stats.awarded} icon={Award} href="/dashboard/shipments/awarded" />
       </div>

       <Collapsible open={showFilters} className="mb-8">
        <CollapsibleContent>
            <div className="surface-light p-4 border border-[#13285A]/20 rounded-lg bg-card text-card-foreground grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4 items-end">
                <div className="relative xl:col-span-1">
                    <label className="text-sm font-semibold text-[#13285A] block mb-1.5">Search Product/Exporter</label>
                    <div className="relative">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#13285A]/60 pointer-events-none" />
                        <Input 
                            placeholder="Search..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="pl-10"
                        />
                    </div>
                </div>
                <div className="xl:col-span-1">
                    <label className="text-sm font-semibold text-[#13285A] block mb-1.5">Status</label>
                    <Select value={statusFilter} onValueChange={setStatusFilter}>
                        <SelectTrigger>
                            <SelectValue placeholder="Filter by status" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="all">All Statuses</SelectItem>
                            <SelectItem value="draft">Draft</SelectItem>
                            <SelectItem value="scheduled">Scheduled</SelectItem>
                            <SelectItem value="live">Live</SelectItem>
                            <SelectItem value="awarded">Awarded</SelectItem>
                        </SelectContent>
                    </Select>
                </div>
                <div className="xl:col-span-1">
                    <label className="text-sm font-semibold text-[#13285A] block mb-1.5">Creation Date</label>
                    <Popover>
                        <PopoverTrigger asChild>
                            <Button
                            variant={"outline"}
                            className={cn(
                                "w-full justify-start text-left font-medium border-[#13285A]/25 bg-white text-[#13285A] hover:bg-[#FAF7F2] hover:text-[#13285A] hover:border-[#13285A]/40",
                                !dateFilter && "text-[#13285A]/55"
                            )}
                            >
                            <CalendarIcon className="mr-2 h-4 w-4 text-[#13285A]/70" />
                            {dateFilter ? format(dateFilter, "PPP") : <span>Pick a date</span>}
                            </Button>
                        </PopoverTrigger>
                        <PopoverContent className="w-auto p-0 bg-white">
                            <Calendar
                                mode="single"
                                selected={dateFilter}
                                onSelect={setDateFilter}
                                initialFocus
                            />
                        </PopoverContent>
                    </Popover>
                </div>
                <div className="xl:col-span-1">
                    <label className="text-sm font-semibold text-[#13285A] block mb-1.5">On Live Date</label>
                    <Popover>
                        <PopoverTrigger asChild>
                            <Button
                            variant={"outline"}
                            className={cn(
                                "w-full justify-start text-left font-medium border-[#13285A]/25 bg-white text-[#13285A] hover:bg-[#FAF7F2] hover:text-[#13285A] hover:border-[#13285A]/40",
                                !goLiveDateFilter && "text-[#13285A]/55"
                            )}
                            >
                            <CalendarIcon className="mr-2 h-4 w-4 text-[#13285A]/70" />
                            {goLiveDateFilter ? format(goLiveDateFilter, "PPP") : <span>Pick a date</span>}
                            </Button>
                        </PopoverTrigger>
                        <PopoverContent className="w-auto p-0 bg-white">
                            <Calendar
                                mode="single"
                                selected={goLiveDateFilter}
                                onSelect={setGoLiveDateFilter}
                                initialFocus
                            />
                        </PopoverContent>
                    </Popover>
                </div>
                <div className="xl:col-span-1">
                    <Button variant="ghost" onClick={clearFilters} className="w-full text-[#13285A] hover:bg-[#13285A]/10 hover:text-[#13285A]">
                        <X className="mr-2 h-4 w-4" /> Clear Filters
                    </Button>
                </div>
            </div>
        </CollapsibleContent>
       </Collapsible>

      {filteredShipments.length > 0 ? (
        <div className="border rounded-lg overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Product</TableHead>
                <TableHead>Exporter</TableHead>
                <TableHead className="hidden md:table-cell">Destination</TableHead>
                <TableHead className="hidden lg:table-cell">Created At</TableHead>
                <TableHead className="hidden lg:table-cell">Scheduled For</TableHead>
                <TableHead className="text-center">Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredShipments.map((shipment) => (
                <TableRow key={shipment.id} onClick={() => handleRowClick(shipment.publicId)} className="cursor-pointer">
                  <TableCell className="font-medium">{shipment.productName || 'N/A'}</TableCell>
                  <TableCell>{shipment.exporterName || 'N/A'}</TableCell>
                  <TableCell className="hidden md:table-cell">{shipment.destination?.portOfDischarge || 'N/A'}</TableCell>
                  <TableCell className="hidden lg:table-cell">{shipment.createdAt ? format(shipment.createdAt.toDate(), "dd/MM/yyyy") : 'N/A'}</TableCell>
                  <TableCell className="hidden lg:table-cell">{shipment.goLiveAt ? format(shipment.goLiveAt.toDate(), "dd/MM/yyyy p") : 'N/A'}</TableCell>
                  <TableCell className="text-center">
                    <Badge variant={getStatusVariant(shipment.status)} className={cn("capitalize", { "animate-blink bg-green-500/80": shipment.status === 'live' })}>
                        {shipment.status}
                    </Badge>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      ) : (
        <div className="surface-light border border-[#13285A]/20 rounded-lg p-12 text-center bg-card text-card-foreground shadow-sm">
          <h2 className="text-xl font-bold text-[#13285A] mb-2">No shipments found</h2>
          <p className="text-[#13285A]/80 font-medium">There are currently no shipments on the platform matching your filters.</p>
        </div>
      )}
    </div>
  );
}

    
