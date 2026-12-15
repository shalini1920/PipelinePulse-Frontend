import { useEffect, useState } from "react";

import {
  LayoutDashboard,
  GitBranch,
  Activity,
  History,
  Settings,
  Bell,
  Search,
  CheckCircle,
  XCircle,
  Zap,
  Clock,
  RefreshCw,
  Server,
  Container,
  CheckCheck,
  X,
  ChevronDown,
  LogOut,
  Info,
} from "lucide-react";

import {
  getBuilds,
  getDockerContainers,
  getDeployments
} from "./services/api";

import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  Tooltip,
  Legend,
} from "chart.js";

import { Bar } from "react-chartjs-2";

ChartJS.register(CategoryScale, LinearScale, BarElement, Tooltip, Legend);

function App() {
  const [builds, setBuilds] = useState([]);
  const [containers, setContainers] = useState([]);
  const [deployments, setDeployments] = useState([]);
  const [deploymentError, setDeploymentError] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [dockerError, setDockerError] = useState("");
  const [activePage, setActivePage] = useState("Dashboard");
  const [searchQuery, setSearchQuery] = useState("");
  const [showSearch, setShowSearch] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const [showProfile, setShowProfile] = useState(false);
  const [profileMessage, setProfileMessage] = useState("");
  const [readNotifications, setReadNotifications] = useState([]);

  const fetchBuilds = async () => {
    try {
      const data = await getBuilds();
      setBuilds(data);
      setError("");
    } catch (err) {
      setError("Unable to connect to the backend.");
      console.error("Build API Error:", err);
    } finally {
      setLoading(false);
    }
  };

  const fetchDockerContainers = async () => {
  try {
    const data = await getDockerContainers();
    setContainers(data);
    setDockerError("");
  } catch (err) {
    setContainers([]);

    if (err.response?.status === 503) {
      setDockerError(
        "Docker monitoring is unavailable in the cloud environment. Run PipelinePulse locally to monitor your Docker containers."
      );
    } else {
      setDockerError("Unable to retrieve Docker containers.");
      console.error("Docker API Error:", err);
    }
  }
};
  
  const fetchDeployments = async () => {
  try {
    const data = await getDeployments();
    setDeployments(data);
    setDeploymentError("");
  } catch (err) {
    setDeploymentError("Unable to retrieve deployment history.");
    console.error("Deployment API Error:", err);
  }
};

  const refreshData = async () => {
  await Promise.all([
    fetchBuilds(),
    fetchDockerContainers(),
    fetchDeployments()
  ]);
};

  useEffect(() => {
    refreshData();

    const interval = setInterval(refreshData, 10000);

    return () => clearInterval(interval);
  }, []);

  const totalBuilds = builds.length;

  const successfulBuilds = builds.filter(
    (build) => build.status?.toUpperCase() === "SUCCESS"
  ).length;

  const failedBuilds = builds.filter(
    (build) => build.status?.toUpperCase() === "FAILURE"
  ).length;

  const pipelines = [...new Set(builds.map((build) => build.pipelineName))];

  const activePipelines = pipelines.length;

  // Docker container statistics
  const totalContainers = containers.length;

  const runningContainers = containers.filter((container) =>
    container.split("|")[2]?.toLowerCase().startsWith("up")
  ).length;

  const stoppedContainers = totalContainers - runningContainers;

  const chartData = {
    labels: ["Successful Builds", "Failed Builds"],
    datasets: [
      {
        label: "Build Count",
        data: [successfulBuilds, failedBuilds],
        backgroundColor: [
          "rgba(34, 197, 94, 0.8)",
          "rgba(239, 68, 68, 0.8)",
        ],
        borderRadius: 8,
        barThickness: 55,
      },
    ],
  };

  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { display: false },
    },
    scales: {
      x: {
        ticks: { color: "#cbd5e1" },
        grid: { display: false },
      },
      y: {
        beginAtZero: true,
        ticks: { color: "#cbd5e1", precision: 0 },
        grid: { color: "rgba(255,255,255,0.08)" },
      },
    },
  };

  const menuItems = [
    { name: "Dashboard", icon: LayoutDashboard },
    { name: "Pipelines", icon: GitBranch },
    { name: "Build Monitor", icon: Activity },
    { name: "Docker Containers", icon: Server },
    { name: "Deployment History", icon: History },
    { name: "Settings", icon: Settings },
  ];

  const sortedBuilds = [...builds].reverse();

  // Build notifications from the latest build and deployment records.
  const notifications = [
    ...builds
      .filter((build) =>
        ["SUCCESS", "FAILURE"].includes(build.status?.toUpperCase())
      )
      .map((build) => ({
        id: `build-${build.id}`,
        type: "build",
        title: `Build #${build.buildNumber} ${build.status?.toLowerCase()}`,
        description: build.pipelineName || "Pipeline",
        status: build.status,
        date: build.buildTime,
        page: "Build Monitor",
      })),
    ...deployments.map((deployment) => ({
      id: `deployment-${deployment.id}`,
      type: "deployment",
      title: `Deployment #${deployment.buildNumber} ${deployment.status?.toLowerCase() || "updated"}`,
      description: `${deployment.pipelineName || "Pipeline"} · ${deployment.environment || "Environment unavailable"}`,
      status: deployment.status,
      date: deployment.deploymentTime,
      page: "Deployment History",
    })),
  ].sort((a, b) => {
    const dateA = a.date ? new Date(a.date).getTime() : 0;
    const dateB = b.date ? new Date(b.date).getTime() : 0;
    return dateB - dateA;
  });

  const unreadNotifications = notifications.filter(
    (notification) => !readNotifications.includes(notification.id)
  );

  const markNotificationAsRead = (notificationId) => {
    setReadNotifications((current) =>
      current.includes(notificationId)
        ? current
        : [...current, notificationId]
    );
  };

  const markAllNotificationsAsRead = () => {
    setReadNotifications(notifications.map((notification) => notification.id));
  };

  const normalizedSearch = searchQuery.trim().toLowerCase();

  const searchResults = normalizedSearch
    ? [
        ...builds.map((build) => ({
          id: `build-${build.id}`,
          title: `Build #${build.buildNumber} — ${build.pipelineName}`,
          category: "Build",
          description: build.status || "Unknown status",
          page: "Build Monitor",
          searchableText: `${build.pipelineName} ${build.buildNumber} ${build.status} ${build.duration}`,
        })),
        ...pipelines.map((pipeline) => ({
          id: `pipeline-${pipeline}`,
          title: pipeline,
          category: "Pipeline",
          description: "Pipeline record",
          page: "Pipelines",
          searchableText: pipeline,
        })),
        ...containers.map((container, index) => {
          const [name, image, status, ports] = container.split("|");
          return {
            id: `container-${name}-${index}`,
            title: name || "Unknown container",
            category: "Docker Container",
            description: status || "Unknown status",
            page: "Docker Containers",
            searchableText: `${name} ${image} ${status} ${ports}`,
          };
        }),
        ...deployments.map((deployment) => ({
          id: `deployment-${deployment.id}`,
          title: `Deployment #${deployment.buildNumber} — ${deployment.pipelineName}`,
          category: "Deployment",
          description: `${deployment.environment || "Environment unavailable"} · ${deployment.status || "Unknown status"}`,
          page: "Deployment History",
          searchableText: `${deployment.pipelineName} ${deployment.buildNumber} ${deployment.environment} ${deployment.status} ${deployment.deploymentTime}`,
        })),
      ]
        .filter((result) =>
          result.searchableText.toLowerCase().includes(normalizedSearch)
        )
        .slice(0, 10)
    : [];

  return (
    <div className="min-h-screen bg-[#0b1020] text-white flex">
      {/* Sidebar */}
      <aside className="w-64 min-h-screen bg-[#11182b] border-r border-white/10 p-6 shrink-0">
        <h1 className="text-2xl font-bold mb-2">
          <span className="text-purple-400">Pipeline</span>Pulse
        </h1>

        <p className="text-xs text-gray-400 mb-10">
          CI/CD Monitoring Dashboard
        </p>

        <nav className="space-y-3">
          {menuItems.map((item) => {
            const Icon = item.icon;

            return (
              <button
                key={item.name}
                onClick={() => setActivePage(item.name)}
                className={`w-full flex items-center gap-3 p-3 rounded-xl text-left transition ${
                  activePage === item.name
                    ? "bg-purple-600/20 text-purple-300"
                    : "text-gray-400 hover:text-white hover:bg-white/5"
                }`}
              >
                <Icon size={20} />
                {item.name}
              </button>
            );
          })}
        </nav>

        <div className="mt-20 p-4 rounded-xl bg-linear-to-br from-purple-600 to-blue-600">
          <Zap size={24} />
          <p className="font-semibold mt-3">PipelinePulse</p>
          <p className="text-xs text-purple-100 mt-1">
            Monitor your CI/CD journey.
          </p>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 min-w-0 p-8">
        {/* Header */}
        <header className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-5 mb-10">
          <div>
            <h2 className="text-3xl font-bold">{activePage}</h2>
            <p className="text-gray-400 mt-2">
              {activePage === "Dashboard"
                ? "Welcome back! Here's your pipeline overview."
                : `Explore your ${activePage.toLowerCase()} information.`}
            </p>
          </div>

          <div className="flex items-center gap-5">
            <button
              onClick={refreshData}
              title="Refresh dashboard data"
              className="text-gray-400 hover:text-purple-400 transition"
            >
              <RefreshCw size={20} />
            </button>

            <button
              onClick={() => {
                setShowSearch((current) => !current);
                setShowNotifications(false);
                setShowProfile(false);
                setSearchQuery("");
              }}
              title="Search PipelinePulse"
              className="text-gray-400 hover:text-purple-400 transition"
            >
              <Search size={20} />
            </button>

            <div className="relative">
              <button
                onClick={() => {
                  setShowNotifications((current) => !current);
                  setShowSearch(false);
                  setShowProfile(false);
                }}
                title="Notifications"
                className="relative text-gray-400 hover:text-purple-400 transition"
              >
                <Bell size={20} />
                {unreadNotifications.length > 0 && (
                  <span className="absolute -top-2 -right-2 min-w-5 h-5 px-1 flex items-center justify-center rounded-full bg-red-500 text-white text-[10px] font-bold">
                    {unreadNotifications.length > 9 ? "9+" : unreadNotifications.length}
                  </span>
                )}
              </button>

              {showNotifications && (
                <div className="absolute right-0 top-10 z-50 w-[min(380px,calc(100vw-2rem))] sm:w-96 max-h-[min(70vh,520px)] overflow-y-auto bg-[#151e33] border border-white/10 rounded-2xl shadow-2xl">
                  <div className="flex items-center justify-between gap-3 p-4 border-b border-white/10">
                    <div>
                      <h3 className="font-semibold text-white">Notifications</h3>
                      <p className="text-xs text-gray-400 mt-1">
                        {unreadNotifications.length} unread
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <button
                        onClick={markAllNotificationsAsRead}
                        disabled={unreadNotifications.length === 0}
                        className="text-xs text-purple-300 hover:text-purple-200 disabled:text-gray-600 disabled:cursor-not-allowed"
                      >
                        Mark all read
                      </button>
                      <button
                        onClick={() => setShowNotifications(false)}
                        title="Close notifications"
                        className="text-gray-400 hover:text-white"
                      >
                        <X size={17} />
                      </button>
                    </div>
                  </div>

                  {notifications.length === 0 ? (
                    <p className="p-5 text-sm text-gray-400">
                      No notifications yet. Build and deployment updates will appear here.
                    </p>
                  ) : (
                    <div className="divide-y divide-white/5">
                      {notifications.slice(0, 20).map((notification) => {
                        const isRead = readNotifications.includes(notification.id);
                        const isSuccess =
                          notification.status?.toUpperCase() === "SUCCESS";

                        return (
                          <button
                            key={notification.id}
                            onClick={() => {
                              markNotificationAsRead(notification.id);
                              setActivePage(notification.page);
                              setShowNotifications(false);
                            }}
                            className={`w-full text-left p-4 hover:bg-white/5 transition ${
                              isRead ? "opacity-65" : "bg-purple-500/5"
                            }`}
                          >
                            <div className="flex items-start gap-3">
                              <span
                                className={`mt-0.5 ${
                                  isSuccess ? "text-green-400" : "text-red-400"
                                }`}
                              >
                                {isSuccess ? (
                                  <CheckCheck size={18} />
                                ) : (
                                  <X size={18} />
                                )}
                              </span>
                              <span className="min-w-0 flex-1">
                                <span className="flex items-center justify-between gap-2">
                                  <span className="text-sm font-medium text-white">
                                    {notification.title}
                                  </span>
                                  {!isRead && (
                                    <span className="w-2 h-2 rounded-full bg-purple-400 shrink-0" />
                                  )}
                                </span>
                                <span className="block text-xs text-gray-400 mt-1">
                                  {notification.description}
                                </span>
                                <span className="block text-[11px] text-gray-500 mt-2">
                                  {notification.date
                                    ? new Date(notification.date).toLocaleString()
                                    : "Time unavailable"}
                                </span>
                              </span>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Profile Menu */}
            <div className="relative">
              <button
                onClick={() => {
                  setShowProfile((current) => !current);
                  setShowNotifications(false);
                  setShowSearch(false);
                  setProfileMessage("");
                }}
                title="Open profile menu"
                aria-expanded={showProfile}
                className="flex items-center gap-2 rounded-xl p-1.5 hover:bg-white/5 transition"
              >
                <span className="w-9 h-9 rounded-full bg-linear-to-br from-purple-500 to-blue-500 flex items-center justify-center text-sm font-bold text-white shadow-lg">
                  S
                </span>
                <span className="hidden sm:block text-left">
                  <span className="block text-sm font-medium text-white">Shalini J</span>
                  <span className="block text-[11px] text-gray-400">Project Owner</span>
                </span>
                <ChevronDown size={16} className="text-gray-400" />
              </button>

              {showProfile && (
                <div className="absolute right-0 top-12 z-50 w-72 overflow-hidden rounded-2xl border border-white/10 bg-[#151e33] shadow-2xl">
                  <div className="border-b border-white/10 bg-linear-to-br from-purple-600/20 to-blue-600/10 p-5">
                    <div className="flex items-center gap-3">
                      <span className="flex h-12 w-12 items-center justify-center rounded-full bg-linear-to-br from-purple-500 to-blue-500 text-lg font-bold text-white">
                        S
                      </span>
                      <div className="min-w-0">
                        <p className="truncate font-semibold text-white">Shalini J</p>
                        <p className="mt-1 text-xs text-gray-400">Project Owner</p>
                      </div>
                    </div>
                    <p className="mt-4 text-xs leading-relaxed text-gray-400">
                      Welcome to your PipelinePulse workspace.
                    </p>
                  </div>

                  <div className="space-y-1 p-2">
                    <button
                      onClick={() => { setActivePage("Dashboard"); setShowProfile(false); }}
                      className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm text-gray-300 transition hover:bg-white/5 hover:text-white"
                    >
                      <LayoutDashboard size={17} className="text-purple-400" />
                      Dashboard
                    </button>
                    <button
                      onClick={() => { setActivePage("Settings"); setShowProfile(false); }}
                      className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm text-gray-300 transition hover:bg-white/5 hover:text-white"
                    >
                      <Settings size={17} className="text-purple-400" />
                      Settings
                    </button>
                    <div className="my-1 border-t border-white/10" />
                    <div className="flex items-center gap-3 px-3 py-2 text-xs text-gray-400">
                      <Info size={16} className="text-blue-400" />
                      PipelinePulse · Demo Workspace
                    </div>
                    <button
                      onClick={() => setProfileMessage("Sign-out is unavailable because authentication has not been configured in this demo.")}
                      className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm text-red-300 transition hover:bg-red-500/10"
                    >
                      <LogOut size={17} />
                      Sign out
                    </button>
                    {profileMessage && (
                      <p className="mx-2 mb-2 rounded-lg bg-white/5 p-2 text-xs leading-relaxed text-gray-400">
                        {profileMessage}
                      </p>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        {showSearch && (
          <section className="mb-8 bg-[#151e33] border border-white/10 rounded-2xl p-5">
            <input
              type="text"
              autoFocus
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
              placeholder="Search builds, pipelines, containers or deployments..."
              className="w-full bg-[#0b1020] border border-white/10 rounded-xl px-4 py-3 text-white placeholder-gray-500 outline-none focus:border-purple-500"
            />

            {searchQuery.trim() !== "" && (
              <div className="mt-4 space-y-2">
                {searchResults.length > 0 ? (
                  searchResults.map((result) => (
                    <button
                      key={result.id}
                      onClick={() => {
                        setActivePage(result.page);
                        setShowSearch(false);
                        setSearchQuery("");
                      }}
                      className="w-full flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1 text-left p-3 rounded-xl bg-white/5 hover:bg-purple-500/10 transition"
                    >
                      <span className="font-medium text-white">{result.title}</span>
                      <span className="text-xs text-gray-400">
                        {result.category} · {result.description}
                      </span>
                    </button>
                  ))
                ) : (
                  <p className="text-sm text-gray-400 py-3">
                    No matching records found.
                  </p>
                )}
              </div>
            )}

            <p className="text-xs text-gray-500 mt-3">
              Search across your PipelinePulse records.
            </p>
          </section>
        )}

        {loading && (
          <p className="text-purple-300 mb-6">Loading build data...</p>
        )}

        {error && <p className="text-red-400 mb-6">{error}</p>}

        {/* Dashboard */}
        {activePage === "Dashboard" && (
          <>
            <section className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-5">
              <SummaryCard
                title="Total Builds"
                value={totalBuilds}
                icon={<Activity />}
                color="text-blue-400"
              />

              <SummaryCard
                title="Successful Builds"
                value={successfulBuilds}
                icon={<CheckCircle />}
                color="text-green-400"
              />

              <SummaryCard
                title="Failed Builds"
                value={failedBuilds}
                icon={<XCircle />}
                color="text-red-400"
              />

              <SummaryCard
                title="Active Pipelines"
                value={activePipelines}
                icon={<GitBranch />}
                color="text-purple-400"
              />
            </section>

            <section className="grid grid-cols-1 xl:grid-cols-2 gap-6 mt-8">
              <div className="bg-[#151e33] border border-white/10 rounded-2xl p-6">
                <h3 className="text-lg font-semibold mb-6">Build Activity</h3>
                <div className="h-64">
                  <Bar data={chartData} options={chartOptions} />
                </div>
              </div>

              <div className="bg-[#151e33] border border-white/10 rounded-2xl p-6">
                <h3 className="text-lg font-semibold mb-5">Recent Builds</h3>
                <BuildList builds={sortedBuilds.slice(0, 5)} />
              </div>
            </section>

            {/* Docker Overview */}
            <section className="mt-8 bg-[#151e33] border border-white/10 rounded-2xl p-6">
              <div className="flex justify-between items-center mb-6">
                <div className="flex items-center gap-3">
                  <Server className="text-purple-400" size={24} />
                  <h3 className="text-lg font-semibold">Docker Overview</h3>
                </div>

                <span className="text-sm text-gray-400">
                  {totalContainers} Total Containers
                </span>
              </div>

              {dockerError ? (
  <div className="rounded-xl border border-blue-400/20 bg-blue-400/5 p-5">
    <div className="flex items-start gap-3">
      <Info className="mt-0.5 text-blue-400 shrink-0" size={20} />
      <div>
        <p className="font-medium text-blue-300">
          Docker monitoring unavailable
        </p>
        <p className="text-sm text-gray-400 mt-2">
          {dockerError}
        </p>
      </div>
    </div>
  </div>
) : (
                <>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
                    <DockerStat
                      title="Total Containers"
                      value={totalContainers}
                      color="text-blue-400"
                    />
                    <DockerStat
                      title="Running"
                      value={runningContainers}
                      color="text-green-400"
                    />
                    <DockerStat
                      title="Stopped"
                      value={stoppedContainers}
                      color="text-red-400"
                    />
                  </div>

                  <DockerContainerList containers={containers.slice(0, 3)} />
                </>
              )}

              <button
                onClick={() => setActivePage("Docker Containers")}
                className="mt-5 text-purple-400 text-sm hover:text-purple-300"
              >
                View all containers →
              </button>
            </section>

            {/* Build History */}
            <section className="mt-8 bg-[#151e33] border border-white/10 rounded-2xl p-6">
              <h3 className="text-lg font-semibold mb-5">Build History</h3>
              <BuildTable builds={sortedBuilds} />
            </section>
          </>
        )}

        {/* Pipelines Page */}
        {activePage === "Pipelines" && (
          <section className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {pipelines.map((pipeline) => {
              const pipelineBuilds = builds.filter(
                (build) => build.pipelineName === pipeline
              );

              const latestBuild = [...pipelineBuilds].reverse()[0];

              return (
                <div
                  key={pipeline}
                  className="bg-[#151e33] border border-white/10 rounded-2xl p-6"
                >
                  <div className="flex justify-between items-center">
                    <GitBranch className="text-purple-400" size={25} />
                    <StatusBadge status={latestBuild?.status} />
                  </div>

                  <h3 className="text-xl font-semibold mt-5">{pipeline}</h3>

                  <p className="text-gray-400 text-sm mt-2">
                    Total builds: {pipelineBuilds.length}
                  </p>

                  <p className="text-gray-400 text-sm mt-2">
                    Latest build: #{latestBuild?.buildNumber}
                  </p>
                </div>
              );
            })}

            {pipelines.length === 0 && (
              <EmptyMessage message="No pipelines found yet." />
            )}
          </section>
        )}

        {/* Build Monitor Page */}
        {activePage === "Build Monitor" && (
          <section className="bg-[#151e33] border border-white/10 rounded-2xl p-6">
            <div className="flex items-center gap-3 mb-6">
              <Activity className="text-purple-400" />
              <h3 className="text-lg font-semibold">Build Monitoring</h3>
            </div>

            <BuildTable builds={sortedBuilds} />
          </section>
        )}

        {/* Docker Containers Page */}
        {activePage === "Docker Containers" && (
          <section className="bg-[#151e33] border border-white/10 rounded-2xl p-6">
            <div className="flex justify-between items-center mb-6">
              <div className="flex items-center gap-3">
                <Container className="text-purple-400" size={25} />
                <h3 className="text-lg font-semibold">
                  Docker Container Monitoring
                </h3>
              </div>

              <button
                onClick={fetchDockerContainers}
                className="flex items-center gap-2 text-sm text-purple-400 hover:text-purple-300"
              >
                <RefreshCw size={16} />
                Refresh
              </button>
            </div>

             {dockerError ? (
  <div className="rounded-xl border border-blue-400/20 bg-blue-400/5 p-5">
    <div className="flex items-start gap-3">
      <Info className="mt-0.5 text-blue-400 shrink-0" size={20} />
      <div>
        <p className="font-medium text-blue-300">
          Docker monitoring unavailable
        </p>
        <p className="text-sm text-gray-400 mt-2">
          {dockerError}
        </p>
      </div>
    </div>
  </div>
) : (
  
              <>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
                  <DockerStat
                    title="Total Containers"
                    value={totalContainers}
                    color="text-blue-400"
                  />
                  <DockerStat
                    title="Running"
                    value={runningContainers}
                    color="text-green-400"
                  />
                  <DockerStat
                    title="Stopped"
                    value={stoppedContainers}
                    color="text-red-400"
                  />
                </div>

                <DockerContainerList containers={containers} />
              </>
            )}
          </section>
        )}

        {/* Deployment History Page */}
        
{/* Deployment History Page */}
{activePage === "Deployment History" && (
  <section className="bg-[#151e33] border border-white/10 rounded-2xl p-6">

    <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4 mb-6">
      <div className="flex items-center gap-3">
        <History size={28} className="text-purple-400" />
        <div>
          <h3 className="text-xl font-semibold">Deployment History</h3>
          <p className="text-sm text-gray-400 mt-1">
            Track your Jenkins deployment events.
          </p>
        </div>
      </div>

      <button
        onClick={fetchDeployments}
        className="flex items-center gap-2 text-sm text-purple-400 hover:text-purple-300"
      >
        <RefreshCw size={16} />
        Refresh
      </button>
    </div>

    {deploymentError ? (
      <p className="text-red-400">{deploymentError}</p>
    ) : deployments.length === 0 ? (
      <EmptyMessage message="No deployment records found yet." />
    ) : (
      <>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
          <DockerStat
            title="Total Deployments"
            value={deployments.length}
            color="text-blue-400"
          />

          <DockerStat
            title="Successful"
            value={deployments.filter(
              (d) => d.status?.toUpperCase() === "SUCCESS"
            ).length}
            color="text-green-400"
          />

          <DockerStat
            title="Failed"
            value={deployments.filter(
              (d) => d.status?.toUpperCase() !== "SUCCESS"
            ).length}
            color="text-red-400"
          />
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead>
              <tr className="text-gray-400 border-b border-white/10">
                <th className="py-4 pr-4">Pipeline</th>
                <th className="py-4 px-4">Build</th>
                <th className="py-4 px-4">Environment</th>
                <th className="py-4 px-4">Status</th>
                <th className="py-4 pl-4">Deployment Time</th>
              </tr>
            </thead>

            <tbody>
              {[...deployments].reverse().map((deployment) => (
                <tr
                  key={deployment.id}
                  className="border-b border-white/5 hover:bg-white/5"
                >
                  <td className="py-4 pr-4 font-medium">
                    {deployment.pipelineName}
                  </td>

                  <td className="py-4 px-4">
                    #{deployment.buildNumber}
                  </td>

                  <td className="py-4 px-4 text-gray-300">
                    {deployment.environment}
                  </td>

                  <td className="py-4 px-4">
                    <StatusBadge status={deployment.status} />
                  </td>

                  <td className="py-4 pl-4 text-gray-400">
                    {deployment.deploymentTime
                      ? new Date(deployment.deploymentTime).toLocaleString()
                      : "Not available"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </>
    )}
  </section>
)}

        {/* Settings Page */}
        {activePage === "Settings" && (
          <section className="bg-[#151e33] border border-white/10 rounded-2xl p-6 max-w-2xl">
            <div className="flex items-center gap-3 mb-6">
              <Settings className="text-purple-400" />
              <h3 className="text-lg font-semibold">Dashboard Settings</h3>
            </div>

            <div className="border-b border-white/10 pb-5">
              <p className="font-medium">Application</p>
              <p className="text-sm text-gray-400 mt-2">
                PipelinePulse CI/CD Monitoring System
              </p>
            </div>

            <div className="border-b border-white/10 py-5">
              <p className="font-medium">Backend Connection</p>
              <p className="text-sm text-green-400 mt-2">
                API endpoint: http://localhost:8081
              </p>
            </div>

            <div className="pt-5">
              <p className="font-medium">Data Source</p>
              <p className="text-sm text-gray-400 mt-2">
                Spring Boot REST API, MySQL and Docker
              </p>
            </div>
          </section>
        )}
      </main>
    </div>
  );
}

function SummaryCard({ title, value, icon, color }) {
  return (
    <div className="bg-[#151e33] border border-white/10 rounded-2xl p-6">
      <div className="flex justify-between items-center">
        <p className="text-gray-400 text-sm">{title}</p>
        <span className={color}>{icon}</span>
      </div>
      <h3 className="text-3xl font-bold mt-4">{value}</h3>
    </div>
  );
}

function DockerStat({ title, value, color }) {
  return (
    <div className="rounded-xl bg-white/5 border border-white/10 p-5">
      <p className="text-sm text-gray-400">{title}</p>
      <p className={`text-3xl font-bold mt-2 ${color}`}>{value}</p>
    </div>
  );
}

function StatusBadge({ status }) {
  const success = status?.toUpperCase() === "SUCCESS";

  return (
    <span
      className={`text-xs font-semibold px-3 py-1 rounded-full ${
        success
          ? "bg-green-500/10 text-green-400"
          : "bg-red-500/10 text-red-400"
      }`}
    >
      {status || "UNKNOWN"}
    </span>
  );
}

function BuildList({ builds }) {
  if (builds.length === 0) {
    return <EmptyMessage message="No build records found." />;
  }

  return (
    <div className="space-y-5">
      {builds.map((build) => (
        <div key={build.id} className="flex items-center justify-between gap-3">
          <div>
            <p className="font-medium text-sm">{build.pipelineName}</p>
            <p className="text-xs text-gray-400 mt-1">
              Build #{build.buildNumber}
            </p>
          </div>
          <StatusBadge status={build.status} />
        </div>
      ))}
    </div>
  );
}

function BuildTable({ builds }) {
  if (builds.length === 0) {
    return <EmptyMessage message="No build records found." />;
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm text-left">
        <thead>
          <tr className="text-gray-400 border-b border-white/10">
            <th className="py-4 pr-4">Pipeline</th>
            <th className="py-4 px-4">Build</th>
            <th className="py-4 px-4">Status</th>
            <th className="py-4 px-4">Duration</th>
            <th className="py-4 pl-4">Build Date & Time</th>
          </tr>
        </thead>
        <tbody>
          {builds.map((build) => (
            <tr
              key={build.id}
              className="border-b border-white/5 hover:bg-white/5"
            >
              <td className="py-4 pr-4 font-medium">{build.pipelineName}</td>
              <td className="py-4 px-4">#{build.buildNumber}</td>
              <td className="py-4 px-4">
                <StatusBadge status={build.status} />
              </td>
              <td className="py-4 px-4">
                <span className="flex items-center gap-2 text-gray-300">
                  <Clock size={15} className="text-purple-400" />
                  {build.duration} sec
                </span>
              </td>
              <td className="py-4 pl-4 text-gray-400">
                {build.buildTime
                  ? new Date(build.buildTime).toLocaleString()
                  : "Not available"}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function DockerContainerList({ containers }) {
  if (containers.length === 0) {
    return <EmptyMessage message="No Docker containers found." />;
  }

  return (
    <div className="space-y-4">
      {containers.map((container, index) => {
        const [name, image, status, ports] = container.split("|");
        const isRunning = status?.toLowerCase().startsWith("up");

        return (
          <div
            key={`${name}-${index}`}
            className="p-5 rounded-xl bg-white/5 border border-white/10"
          >
            <div className="flex flex-col md:flex-row md:justify-between md:items-center gap-3">
              <div className="flex items-center gap-3">
                <Server className="text-purple-400" size={25} />
                <div>
                  <h4 className="font-semibold">{name || "Unknown"}</h4>
                  <p className="text-xs text-gray-400 mt-1">
                    {image || "Image unavailable"}
                  </p>
                </div>
              </div>

              <span
                className={`text-xs font-semibold px-3 py-1 rounded-full w-fit ${
                  isRunning
                    ? "bg-green-500/10 text-green-400"
                    : "bg-red-500/10 text-red-400"
                }`}
              >
                {isRunning ? "RUNNING" : "STOPPED"}
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mt-5 text-sm">
              <div>
                <p className="text-gray-500 text-xs">Container Status</p>
                <p className="text-gray-300 mt-1">{status || "Unknown"}</p>
              </div>

              <div>
                <p className="text-gray-500 text-xs">Ports</p>
                <p className="text-gray-300 mt-1 break-all">
                  {ports || "No ports exposed"}
                </p>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}

function EmptyMessage({ message }) {
  return <p className="text-gray-400 text-sm py-4">{message}</p>;
}

export default App;