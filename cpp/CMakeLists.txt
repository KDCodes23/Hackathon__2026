cmake_minimum_required(VERSION 3.16)
project(PCMaternalCore CXX)

set(CMAKE_CXX_STANDARD 17)
set(CMAKE_CXX_STANDARD_REQUIRED ON)

add_library(pcmaternal_core STATIC
    PCMaternalCore.hpp
    PCMaternalCore.cpp
)

target_include_directories(pcmaternal_core PUBLIC ${CMAKE_CURRENT_SOURCE_DIR})

enable_testing()
add_executable(test_pcmaternal_core tests/test_core.cpp)
target_link_libraries(test_pcmaternal_core PRIVATE pcmaternal_core)
add_test(NAME PCMaternalCoreTests COMMAND test_pcmaternal_core)
