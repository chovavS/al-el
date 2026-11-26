<%@ page contentType="text/html;charset=UTF-8" language="java" isErrorPage="true" %>
<%@ taglib prefix="c" uri="jakarta.tags.core" %>
<c:set var="pageTitle" value="Something went wrong"/>
<%@ include file="includes/header.jspf" %>

<section class="card">
    <h1>Something went wrong</h1>
    <c:choose>
        <c:when test="${not empty errorMessage}">
            <p class="notice notice-error"><c:out value="${errorMessage}"/></p>
        </c:when>
        <c:when test="${not empty pageContext.exception}">
            <p class="notice notice-error">The server could not complete this request.</p>
        </c:when>
        <c:otherwise>
            <p class="notice notice-error">The page you asked for is not available.</p>
        </c:otherwise>
    </c:choose>
    <p><a class="secondary-button" href="${pageContext.request.contextPath}/home">Back to the home page</a></p>
</section>

<%@ include file="includes/footer.jspf" %>
